// Package api mounts the six GreenLedger services in one HTTP function.
package api

import (
	"bytes"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/shopspring/decimal"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	glog "gorm.io/gorm/logger"

	calc "github.com/sloweyyy/GreenLedger/services/calculator/host"
	cert "github.com/sloweyyy/GreenLedger/services/certifier/host"
	report "github.com/sloweyyy/GreenLedger/services/reporting/host"
	track "github.com/sloweyyy/GreenLedger/services/tracker/host"
	auth "github.com/sloweyyy/GreenLedger/services/user-auth/host"
	wallet "github.com/sloweyyy/GreenLedger/services/wallet/host"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
	"github.com/sloweyyy/GreenLedger/shared/middleware"
)

var mu sync.Mutex
var pool *gorm.DB
var l = logger.New("error")

func init() { gin.SetMode(gin.ReleaseMode) }

func connect() (*gorm.DB, error) {
	mu.Lock()
	defer mu.Unlock()
	if pool != nil {
		return pool, nil
	}
	dsn := os.Getenv("GL_DSN")
	if dsn == "" || len(os.Getenv("GL_SECRET")) < 32 {
		return nil, errors.New("missing configuration")
	}
	db, err := gorm.Open(postgres.New(postgres.Config{DSN: dsn, PreferSimpleProtocol: true}), &gorm.Config{Logger: glog.Default.LogMode(glog.Silent), NowFunc: func() time.Time { return time.Now().UTC() }})
	if err != nil {
		return nil, err
	}
	sql, err := db.DB()
	if err != nil {
		return nil, err
	}
	sql.SetMaxOpenConns(4)
	sql.SetMaxIdleConns(2)
	sql.SetConnMaxIdleTime(time.Minute)
	pool = db
	return db, nil
}

// Migrate runs only from the deployment command, never during a cold start.
func Migrate() error {
	db, err := connect()
	if err != nil {
		return err
	}
	return db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Exec("CREATE TABLE IF NOT EXISTS request_limits (key text primary key, hits integer not null, until_at timestamptz not null)").Error; err != nil {
			return err
		}
		d := &database.PostgresDB{DB: tx}
		for _, f := range []func(*database.PostgresDB, *logger.Logger) error{auth.Migrate, calc.Migrate, track.Migrate, wallet.Migrate, cert.Migrate, report.Migrate} {
			if err := f(d, l); err != nil {
				return err
			}
		}
		return nil
	})
}

func routes(db *database.PostgresDB) *gin.Engine {
	e := gin.New()
	e.RedirectTrailingSlash = false
	secret := os.Getenv("GL_SECRET")
	a := auth.New(db, l, secret)
	e.POST("/auth/register", a.Register)
	e.POST("/auth/login", a.Login)
	e.POST("/auth/logout", a.Logout)
	v := e.Group("", middleware.NewAuthMiddleware(secret, l).RequireAuth())
	w := wallet.New(db, l)
	t := track.New(db, l, w.Award)
	c := calc.New(db, l)
	r := report.New(db, l)
	s := cert.New(db, l)
	v.GET("/calculator/calculations", c.GetCalculationHistory)
	v.POST("/calculator/calculate", c.CalculateFootprint)
	v.GET("/tracker/activities", t.GetUserActivities)
	v.POST("/tracker/activities", func(ctx *gin.Context) {
		var body struct {
			Kind     string  `json:"activity_type"`
			Qty      float64 `json:"quantity"`
			Distance float64 `json:"distance"`
			Source   string  `json:"source"`
			Unit     string  `json:"unit"`
		}
		if !readJSON(ctx, &body) || body.Source != "manual" || body.Qty <= 0 || body.Qty > 1000000 || !(body.Kind == "recycling" && body.Unit == "kg" || (body.Kind == "walking" || body.Kind == "biking") && body.Unit == "km" && body.Distance == body.Qty) {
			ctx.JSON(400, gin.H{"error": "Invalid activity"})
			return
		}
		t.LogActivity(ctx)
	})
	v.GET("/wallet/balance", w.GetBalance)
	v.GET("/wallet/transactions", w.GetTransactionHistory)
	v.POST("/wallet/transfer", func(ctx *gin.Context) {
		var body struct {
			To     string          `json:"to_user_id"`
			Amount decimal.Decimal `json:"amount"`
		}
		user, _ := middleware.GetUserID(ctx)
		if !readJSON(ctx, &body) || !validAmount(body.Amount) {
			ctx.JSON(400, gin.H{"error": "Invalid transfer"})
			return
		}
		id, err := uuid.Parse(body.To)
		var count int64
		if err != nil || id.String() != body.To || body.To == user || db.Table("users").Where("id = ?", body.To).Count(&count).Error != nil || count != 1 {
			ctx.JSON(400, gin.H{"error": "Enter another registered user’s ID"})
			return
		}
		w.TransferCredits(ctx)
	})
	v.GET("/certificates", s.GetUserCertificates)
	v.POST("/certificates", func(ctx *gin.Context) {
		var body struct {
			Credits decimal.Decimal `json:"credits_used"`
		}
		if !readJSON(ctx, &body) || !validAmount(body.Credits) {
			ctx.JSON(400, gin.H{"error": "Invalid credit amount"})
			return
		}
		user, _ := middleware.GetUserID(ctx)
		if err := w.Spend(ctx.Request.Context(), user, body.Credits); err != nil {
			ctx.JSON(409, gin.H{"error": "Cannot debit these credits"})
			return
		}
		// Only non-tradable internal activity records can be issued here.
		b, _ := json.Marshal(gin.H{"user_id": user, "type": "activity", "project_name": cert.Project, "credits_used": body.Credits, "carbon_offset": 0, "vintage_year": time.Now().Year()})
		ctx.Request.Body = io.NopCloser(bytes.NewReader(b))
		s.IssueCertificate(ctx)
	})
	v.GET("/reports", r.GetUserReports)
	v.POST("/reports", r.GenerateReport)
	v.GET("/reports/:id/download", report.Download(db))
	return e
}
func validAmount(n decimal.Decimal) bool {
	return n.Exponent() >= -4 && n.Exponent() <= 7 && n.IsPositive() && n.LessThanOrEqual(decimal.NewFromInt(1000000))
}
func readJSON(c *gin.Context, dst any) bool {
	b, err := io.ReadAll(c.Request.Body)
	if err != nil {
		return false
	}
	c.Request.Body = io.NopCloser(bytes.NewReader(b))
	return json.Unmarshal(b, dst) == nil
}
func reject(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(gin.H{"error": msg})
}
func Handler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	defer func() {
		if recover() != nil {
			reject(w, 500, "Request failed")
		}
	}()
	db, err := connect()
	if err != nil {
		reject(w, 503, "Database unavailable")
		return
	}
	q := r.URL.Query()
	path := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/api/v1"), "/")
	if q.Has("route") {
		path = "/" + strings.Trim(q.Get("route"), "/")
		q.Del("route")
		r.URL.RawQuery = q.Encode()
	}
	r.URL.Path = path
	if path == "/health" {
		if db.WithContext(r.Context()).Exec("SELECT 1 FROM users,calculations,eco_activities,wallets,certificates,reports LIMIT 0").Error != nil {
			reject(w, 503, "Database unavailable")
			return
		}
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, `{"status":"healthy"}`)
		return
	}
	if r.Method != "GET" && r.Method != "POST" {
		reject(w, 405, "Method not allowed")
		return
	}
	if r.Method == "POST" {
		r.Body = http.MaxBytesReader(w, r.Body, 32768)
		ip := strings.Split(r.Header.Get("X-Vercel-Forwarded-For"), ",")[0]
		if ip == "" {
			ip = strings.Split(r.Header.Get("X-Forwarded-For"), ",")[0]
		}
		key := fmt.Sprintf("%x", sha256.Sum256([]byte(os.Getenv("GL_SECRET")+ip)))
		var hits int
		if err := db.WithContext(r.Context()).Raw(`INSERT INTO request_limits VALUES (?,1,now()+interval '1 minute') ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN request_limits.until_at<now() THEN 1 ELSE request_limits.hits+1 END,until_at=greatest(request_limits.until_at,CASE WHEN request_limits.until_at<now() THEN excluded.until_at ELSE request_limits.until_at END) RETURNING hits`, key).Scan(&hits).Error; err != nil || hits > 50 {
			reject(w, 429, "Try again in a minute")
			return
		}
	}
	limit, _ := strconv.Atoi(q.Get("limit"))
	if q.Has("limit") && (limit < 1 || limit > 100) {
		reject(w, 400, "Invalid limit")
		return
	}
	// Buffer until commit. A failed downstream handler rolls back every write.
	out := httptest.NewRecorder()
	failed := errors.New("request rejected")
	err = db.WithContext(r.Context()).Transaction(func(tx *gorm.DB) error {
		if strings.HasPrefix(path, "/wallet/") || r.Method == "POST" && (path == "/tracker/activities" || path == "/certificates") {
			if err := tx.Exec("SELECT pg_advisory_xact_lock(947310)").Error; err != nil {
				return err
			}
		}
		routes(&database.PostgresDB{DB: tx}).ServeHTTP(out, r)
		if out.Code >= 400 {
			return failed
		}
		return nil
	})
	if err != nil && err != failed {
		reject(w, 503, "Transaction failed")
		return
	}
	if out.Code >= 400 {
		var result struct{ Error string }
		_ = json.Unmarshal(out.Body.Bytes(), &result)
		if result.Error == "" {
			result.Error = http.StatusText(out.Code)
		}

		reject(w, out.Code, result.Error)
		return
	}
	w.Header().Set("Content-Type", out.Header().Get("Content-Type"))
	if h := out.Header().Get("Content-Disposition"); h != "" {
		w.Header().Set("Content-Disposition", h)
	}
	w.WriteHeader(out.Code)
	_, _ = out.Body.WriteTo(w)
}
