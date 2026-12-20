package host

import (
	"context"
	"fmt"

	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/models"
	"github.com/sloweyyy/GreenLedger/services/user-auth/internal/repository"
	sharedLogger "github.com/sloweyyy/GreenLedger/shared/logger"
)

func InitializeRolesAndPermissions(ctx context.Context, roleRepo *repository.RoleRepository, permissionRepo *repository.PermissionRepository, logger *sharedLogger.Logger) error {
	// Check if roles already exist
	roles, err := roleRepo.List(ctx)
	if err != nil {
		return fmt.Errorf("failed to check existing roles: %w", err)
	}

	if len(roles) > 0 {
		logger.LogInfo(ctx, "roles and permissions already initialized")
		return nil
	}

	logger.LogInfo(ctx, "initializing default roles and permissions")

	// Create default permissions
	defaultPermissions := []*models.Permission{
		// User permissions
		{Name: "user:read", Resource: models.ResourceUser, Action: models.PermissionRead, Description: "Read user data"},
		{Name: "user:write", Resource: models.ResourceUser, Action: models.PermissionWrite, Description: "Write user data"},
		{Name: "user:delete", Resource: models.ResourceUser, Action: models.PermissionDelete, Description: "Delete user data"},
		{Name: "user:admin", Resource: models.ResourceUser, Action: models.PermissionAdmin, Description: "Admin user operations"},

		// Calculation permissions
		{Name: "calculation:read", Resource: models.ResourceCalculation, Action: models.PermissionRead, Description: "Read calculations"},
		{Name: "calculation:write", Resource: models.ResourceCalculation, Action: models.PermissionWrite, Description: "Create calculations"},
		{Name: "calculation:delete", Resource: models.ResourceCalculation, Action: models.PermissionDelete, Description: "Delete calculations"},

		// Wallet permissions
		{Name: "wallet:read", Resource: models.ResourceWallet, Action: models.PermissionRead, Description: "Read wallet data"},
		{Name: "wallet:write", Resource: models.ResourceWallet, Action: models.PermissionWrite, Description: "Manage wallet"},

		// Report permissions
		{Name: "report:read", Resource: models.ResourceReport, Action: models.PermissionRead, Description: "Read reports"},
		{Name: "report:write", Resource: models.ResourceReport, Action: models.PermissionWrite, Description: "Create reports"},

		// Certificate permissions
		{Name: "certificate:read", Resource: models.ResourceCertificate, Action: models.PermissionRead, Description: "Read certificates"},
		{Name: "certificate:write", Resource: models.ResourceCertificate, Action: models.PermissionWrite, Description: "Issue certificates"},
	}

	if err := permissionRepo.BulkCreate(ctx, defaultPermissions); err != nil {
		return fmt.Errorf("failed to create default permissions: %w", err)
	}

	// Create default roles
	adminRole := &models.Role{
		Name:        models.RoleAdmin,
		Description: "Administrator with full access",
	}

	userRole := &models.Role{
		Name:        models.RoleUser,
		Description: "Regular user with basic access",
	}

	moderatorRole := &models.Role{
		Name:        models.RoleModerator,
		Description: "Moderator with limited admin access",
	}

	// Create roles
	if err := roleRepo.Create(ctx, adminRole); err != nil {
		return fmt.Errorf("failed to create admin role: %w", err)
	}

	if err := roleRepo.Create(ctx, userRole); err != nil {
		return fmt.Errorf("failed to create user role: %w", err)
	}

	if err := roleRepo.Create(ctx, moderatorRole); err != nil {
		return fmt.Errorf("failed to create moderator role: %w", err)
	}

	// Assign permissions to admin role (all permissions)
	for _, permission := range defaultPermissions {
		if err := roleRepo.AssignPermission(ctx, adminRole.ID, permission.ID); err != nil {
			logger.LogError(ctx, "failed to assign permission to admin role", err,
				sharedLogger.String("permission", permission.Name))
		}
	}

	// Assign basic permissions to user role
	userPermissions := []string{
		"user:read", "user:write",
		"calculation:read", "calculation:write",
		"wallet:read", "wallet:write",
		"report:read",
		"certificate:read",
	}

	for _, permName := range userPermissions {
		for _, permission := range defaultPermissions {
			if permission.Name == permName {
				if err := roleRepo.AssignPermission(ctx, userRole.ID, permission.ID); err != nil {
					logger.LogError(ctx, "failed to assign permission to user role", err,
						sharedLogger.String("permission", permission.Name))
				}
				break
			}
		}
	}

	logger.LogInfo(ctx, "default roles and permissions initialized successfully",
		sharedLogger.Int("permissions_count", len(defaultPermissions)),
		sharedLogger.Int("roles_count", 3))

	return nil
}
