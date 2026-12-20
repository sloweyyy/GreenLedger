// Package host connects the service to the shared HTTP deployment.
package host

import (
	"context"

	"github.com/sloweyyy/GreenLedger/services/calculator/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/models"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/calculator/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	if err := db.Migrate(&models.Calculation{}, &models.Activity{}, &models.EmissionFactor{}); err != nil {
		return err
	}
	return InitializeEmissionFactors(context.Background(), repository.NewEmissionFactorRepository(db, l), l)
}
func New(db *database.PostgresDB, l *logger.Logger) *handler.CalculatorHandler {
	return handler.NewCalculatorHandler(service.NewCalculatorService(repository.NewCalculationRepository(db, l), repository.NewEmissionFactorRepository(db, l), l), l)
}
