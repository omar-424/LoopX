-- Migration Script: Add ON DELETE CASCADE to orders foreign key
-- This ensures that when a customer (user) is deleted, all their orders are deleted

-- Drop the existing foreign key constraint
ALTER TABLE `orders` DROP FOREIGN KEY `orders_ibfk_1`;

-- Add the foreign key constraint with ON DELETE CASCADE
ALTER TABLE `orders` ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`user_id`) ON DELETE CASCADE;

-- Verify the changes
SHOW CREATE TABLE `orders`;
