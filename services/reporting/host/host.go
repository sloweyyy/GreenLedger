// Package host connects the service to the shared HTTP deployment.
package host

import (
	"context"

	"github.com/gin-gonic/gin"

	"github.com/sloweyyy/GreenLedger/services/reporting/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/reporting/internal/models"
	"github.com/sloweyyy/GreenLedger/services/reporting/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/reporting/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
	"github.com/sloweyyy/GreenLedger/shared/middleware"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	// User IDs are not unique in report schedules.
	db.DisableForeignKeyConstraintWhenMigrating = true
	defer func() { db.DisableForeignKeyConstraintWhenMigrating = false }()
	if err := db.Migrate(
		&models.Report{},
		&models.ReportSchedule{},
		&models.ReportTemplate{},
		&models.ReportData{},
		&Document{}); err != nil {
		return err
	}
	return nil
}

type Document struct {
	Path    string `gorm:"primaryKey"`
	Content []byte
}
type store struct{ db *database.PostgresDB }

func (s store) Save(ctx context.Context, path string, b []byte) error {
	return s.db.WithContext(ctx).Create(&Document{path, b}).Error
}
func (s store) Delete(ctx context.Context, path string) error {
	return s.db.WithContext(ctx).Delete(&Document{}, "path = ?", path).Error
}
func New(db *database.PostgresDB, l *logger.Logger) *handler.ReportingHandler {
	reports := service.NewReportingService(repository.NewReportRepository(db, l), service.NewDatabaseDataCollector(db, db, db, l), service.NewPDFReportRenderer(l), store{db}, l)
	return handler.NewReportingHandler(reports, l)
}
func Download(db *database.PostgresDB) gin.HandlerFunc {
	return func(c *gin.Context) {
		user, _ := middleware.GetUserID(c)
		var doc Document
		if db.First(&doc, "path = ?", "reports/"+user+"/"+c.Param("id")+".pdf").Error != nil {
			c.Status(404)
			return
		}
		c.Header("Content-Disposition", "attachment; filename=GreenLedger.pdf")
		c.Data(200, "application/pdf", doc.Content)
	}
}
