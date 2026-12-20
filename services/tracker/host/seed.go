package host

import (
	"context"
	"fmt"

	"github.com/sloweyyy/GreenLedger/services/tracker/internal/models"
	"github.com/sloweyyy/GreenLedger/services/tracker/internal/repository"
	sharedLogger "github.com/sloweyyy/GreenLedger/shared/logger"
)

func InitializeActivityTypes(ctx context.Context, activityTypeRepo *repository.ActivityTypeRepository, logger *sharedLogger.Logger) error {
	// Check if activity types already exist
	activityTypes, err := activityTypeRepo.GetAll(ctx)
	if err != nil {
		return fmt.Errorf("failed to check existing activity types: %w", err)
	}

	if len(activityTypes) > 0 {
		logger.LogInfo(ctx, "activity types already initialized")
		return nil
	}

	logger.LogInfo(ctx, "initializing default activity types")

	defaultActivityTypes := []*models.ActivityType{
		// Transport activities
		{
			Name:                 models.ActivityBiking,
			Category:             models.CategoryTransport,
			Description:          "Cycling instead of using motorized transport",
			Icon:                 "🚴",
			BaseCreditsPerUnit:   0.5,
			Unit:                 "km",
			IsActive:             true,
			RequiresVerification: false,
		},
		{
			Name:                 models.ActivityWalking,
			Category:             models.CategoryTransport,
			Description:          "Walking instead of using motorized transport",
			Icon:                 "🚶",
			BaseCreditsPerUnit:   0.3,
			Unit:                 "km",
			IsActive:             true,
			RequiresVerification: false,
		},
		{
			Name:                 models.ActivityPublicTransit,
			Category:             models.CategoryTransport,
			Description:          "Using public transportation",
			Icon:                 "🚌",
			BaseCreditsPerUnit:   0.2,
			Unit:                 "km",
			IsActive:             true,
			RequiresVerification: false,
		},
		{
			Name:                 models.ActivityCarPooling,
			Category:             models.CategoryTransport,
			Description:          "Sharing rides with others",
			Icon:                 "🚗",
			BaseCreditsPerUnit:   0.1,
			Unit:                 "km",
			IsActive:             true,
			RequiresVerification: false,
		},

		// Energy activities
		{
			Name:                 models.ActivitySolarEnergy,
			Category:             models.CategoryEnergy,
			Description:          "Using solar energy",
			Icon:                 "☀️",
			BaseCreditsPerUnit:   1.0,
			Unit:                 "kWh",
			IsActive:             true,
			RequiresVerification: true,
		},

		// Waste activities
		{
			Name:                 models.ActivityRecycling,
			Category:             models.CategoryWaste,
			Description:          "Recycling materials",
			Icon:                 "♻️",
			BaseCreditsPerUnit:   0.1,
			Unit:                 "kg",
			IsActive:             true,
			RequiresVerification: false,
		},
		{
			Name:                 models.ActivityComposting,
			Category:             models.CategoryWaste,
			Description:          "Composting organic waste",
			Icon:                 "🌱",
			BaseCreditsPerUnit:   0.2,
			Unit:                 "kg",
			IsActive:             true,
			RequiresVerification: false,
		},

		// Nature activities
		{
			Name:                 models.ActivityTreePlanting,
			Category:             models.CategoryNature,
			Description:          "Planting trees",
			Icon:                 "🌳",
			BaseCreditsPerUnit:   5.0,
			Unit:                 "units",
			IsActive:             true,
			RequiresVerification: true,
		},

		// Consumption activities
		{
			Name:                 models.ActivityLocalShopping,
			Category:             models.CategoryConsumption,
			Description:          "Shopping locally to reduce transport emissions",
			Icon:                 "🛒",
			BaseCreditsPerUnit:   1.0,
			Unit:                 "units",
			IsActive:             true,
			RequiresVerification: false,
		},
		{
			Name:                 models.ActivityVegetarianMeal,
			Category:             models.CategoryConsumption,
			Description:          "Eating vegetarian meals",
			Icon:                 "🥗",
			BaseCreditsPerUnit:   0.5,
			Unit:                 "units",
			IsActive:             true,
			RequiresVerification: false,
		},
	}

	if err := activityTypeRepo.BulkCreate(ctx, defaultActivityTypes); err != nil {
		return fmt.Errorf("failed to create default activity types: %w", err)
	}

	logger.LogInfo(ctx, "default activity types initialized successfully",
		sharedLogger.Int("count", len(defaultActivityTypes)))

	return nil
}
