// Package main is the entrypoint for the GreenLedger tracker service.
package main

import (
	"context"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/sloweyyy/GreenLedger/services/tracker/host"

	"github.com/gin-gonic/gin"

	"github.com/sloweyyy/GreenLedger/services/tracker/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/models"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/config"
	"github.com/sloweyyy/GreenLedger/shared/database"
	sharedLogger "github.com/sloweyyy/GreenLedger/shared/logger"
	"github.com/sloweyyy/GreenLedger/shared/middleware"
)

// @title GreenLedger Activity Tracker Service API
// @version 1.0
// @description Activity tracking service for eco-friendly activities in GreenLedger
// @termsOfService http://swagger.io/terms/

// @contact.name API Support
// @contact.url http://www.greenledger.com/support
// @contact.email truonglevinhphuc2006@gmail.com

// @license.name MIT
// @license.url https://opensource.org/licenses/MIT

// @host localhost:8082
// @BasePath /api/v1

// @securityDefinitions.apikey BearerAuth
// @in header
// @name Authorization
// @description Type "Bearer" followed by a space and JWT token.

func main() {
	// Load configuration
	cfg, err := config.LoadConfig()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Override database name for tracker service
	cfg.Database.DBName = "tracker_db"
	cfg.Server.Port = 8082
	cfg.Server.GRPCPort = 9082

	// Initialize logger
	logger := sharedLogger.New(cfg.Server.LogLevel).WithService("tracker")

	// Initialize database
	db, err := database.NewPostgresDB(&cfg.Database, logger)
	if err != nil {
		logger.LogError(context.Background(), "failed to connect to database", err)
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Run database migrations
	if err := db.Migrate(
		&models.EcoActivity{},
		&models.ActivityType{},
		&models.CreditRule{},
		&models.ActivityChallenge{},
		&models.ChallengeParticipant{},
		&models.IoTDevice{},
	); err != nil {
		logger.LogError(context.Background(), "failed to run migrations", err)
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize repositories
	activityRepo := repository.NewActivityRepository(db, logger)
	activityTypeRepo := repository.NewActivityTypeRepository(db, logger)
	creditRuleRepo := repository.NewCreditRuleRepository(db, logger)

	// Initialize event publisher
	var eventPublisher service.EventPublisher
	if cfg.Server.Environment == "production" {
		eventPublisher = service.NewKafkaEventPublisher(cfg.Kafka.Brokers, logger)
	} else {
		eventPublisher = service.NewMockEventPublisher(logger)
	}

	// Initialize services
	trackerService := service.NewTrackerService(
		activityRepo,
		activityTypeRepo,
		creditRuleRepo,
		eventPublisher,
		logger,
	)

	// Initialize middleware
	authMiddleware := middleware.NewAuthMiddleware(cfg.Server.JWTSecret, logger)

	// Initialize handlers
	trackerHandler := handler.NewTrackerHandler(trackerService, logger)

	// Setup Gin router
	if cfg.Server.Environment == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()
	router.Use(gin.Recovery())
	router.Use(middleware.RequestLogger(logger))
	router.Use(middleware.CORS())

	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		if err := db.HealthCheck(c.Request.Context()); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{
				"status": "unhealthy",
				"error":  err.Error(),
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"status":  "healthy",
			"service": "tracker",
			"version": "1.0.0",
		})
	})

	// API routes
	v1 := router.Group("/api/v1")
	trackerHandler.RegisterRoutes(v1, authMiddleware)

	// Create HTTP server
	server := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.Server.Port),
		Handler:      router,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Start server in a goroutine
	go func() {
		logger.LogInfo(context.Background(), "starting tracker service",
			sharedLogger.Int("port", cfg.Server.Port),
			sharedLogger.String("environment", cfg.Server.Environment))

		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.LogError(context.Background(), "failed to start server", err)
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	// Initialize default activity types
	go func() {
		if err := host.InitializeActivityTypes(context.Background(), activityTypeRepo, logger); err != nil {
			logger.LogError(context.Background(), "failed to initialize activity types", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown the server
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.LogInfo(context.Background(), "shutting down tracker service")

	// Graceful shutdown with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		logger.LogError(context.Background(), "server forced to shutdown", err)
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	// Close event publisher
	if kafkaPublisher, ok := eventPublisher.(*service.KafkaEventPublisher); ok {
		kafkaPublisher.Close()
	}

	logger.LogInfo(context.Background(), "tracker service stopped")
}
