// Package host connects the service to the shared HTTP deployment.
package host

import (
	"context"
	"errors"

	"github.com/sloweyyy/GreenLedger/services/tracker/internal/handler"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/models"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/repository"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/service"
	"github.com/sloweyyy/GreenLedger/shared/database"
	"github.com/sloweyyy/GreenLedger/shared/logger"
)

func Migrate(db *database.PostgresDB, l *logger.Logger) error {
	if err := db.Migrate(
		&models.EcoActivity{},
		&models.ActivityType{},
		&models.CreditRule{},
		&models.ActivityChallenge{},
		&models.ChallengeParticipant{},
		&models.IoTDevice{},
	); err != nil {
		return err
	}
	return InitializeActivityTypes(context.Background(), repository.NewActivityTypeRepository(db, l), l)
}

type Award func(context.Context, string, string, string, float64) error

func (a Award) PublishCreditEarned(ctx context.Context, e *service.CreditEarnedEvent) error {
	if a == nil {
		return errors.New("missing wallet")
	}
	return a(ctx, e.UserID, e.ActivityID, e.Description, e.CreditsEarned)
}
func New(db *database.PostgresDB, l *logger.Logger, award Award) *handler.TrackerHandler {
	t := service.NewTrackerService(repository.NewActivityRepository(db, l), repository.NewActivityTypeRepository(db, l), repository.NewCreditRuleRepository(db, l), award, l)
	return handler.NewTrackerHandler(t, l)
}
func (Award) Transactional() {}
