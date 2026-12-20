// Package main is the entrypoint for the GreenLedger calculator service.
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

	"github.com/sloweyyy/GreenLedger/services/calculator/host"

	"github.com/gin-gonic/gin"

	"github.com/sloweyyy/GreenLedger/services/calculator/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/models"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/config"
	"github.com/sloweyyy/GreenLedger/shared/database"
	sharedLogger "github.com/sloweyyy/GreenLedger/shared/logger"
	"github.com/sloweyyy/GreenLedger/shared/middleware"
)

// @title GreenLedger Calculator Service API
// @version 1.0
// @description Carbon footprint calculation service for GreenLedger
// @termsOfService http://swagger.io/terms/

// @contact.name API Support
// @contact.url http://www.greenledger.com/support
// @contact.email truonglevinhphuc2006@gmail.com

// @license.name MIT
// @license.url https://opensource.org/licenses/MIT

// @host localhost:8081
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

	// Override database name for calculator service
	cfg.Database.DBName = "calculator_db"
	cfg.Server.Port = 8081
	cfg.Server.GRPCPort = 9081

	// Initialize logger
	logger := sharedLogger.New(cfg.Server.LogLevel).WithService("calculator")

	// Initialize database
	db, err := database.NewPostgresDB(&cfg.Database, logger)
	if err != nil {
		logger.LogError(context.Background(), "failed to connect to database", err)
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Run database migrations
	if err := db.Migrate(&models.Calculation{}, &models.Activity{}, &models.EmissionFactor{}); err != nil {
		logger.LogError(context.Background(), "failed to run migrations", err)
		log.Fatalf("Failed to run migrations: %v", err)
	}

	// Initialize repositories
	calculationRepo := repository.NewCalculationRepository(db, logger)
	emissionFactorRepo := repository.NewEmissionFactorRepository(db, logger)

	// Initialize services
	calculatorService := service.NewCalculatorService(calculationRepo, emissionFactorRepo, logger)

	// Initialize middleware
	authMiddleware := middleware.NewAuthMiddleware(cfg.Server.JWTSecret, logger)

	// Initialize handlers
	calculatorHandler := handler.NewCalculatorHandler(calculatorService, logger)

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
			"service": "calculator",
			"version": "1.0.0",
		})
	})

	// API routes
	v1 := router.Group("/api/v1")
	calculatorHandler.RegisterRoutes(v1, authMiddleware)

	// Swagger documentation
	// router.GET("/swagger/*any", ginSwagger.WrapHandler(swaggerFiles.Handler))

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
		logger.LogInfo(context.Background(), "starting calculator service",
			sharedLogger.Int("port", cfg.Server.Port),
			sharedLogger.String("environment", cfg.Server.Environment))

		if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.LogError(context.Background(), "failed to start server", err)
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	// Initialize default emission factors
	go func() {
		if err := host.InitializeEmissionFactors(context.Background(), emissionFactorRepo, logger); err != nil {
			logger.LogError(context.Background(), "failed to initialize emission factors", err)
		}
	}()

	// Wait for interrupt signal to gracefully shutdown the server
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	logger.LogInfo(context.Background(), "shutting down calculator service")

	// Graceful shutdown with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	if err := server.Shutdown(ctx); err != nil {
		logger.LogError(context.Background(), "server forced to shutdown", err)
		log.Fatalf("Server forced to shutdown: %v", err)
	}

	logger.LogInfo(context.Background(), "calculator service stopped")
}
