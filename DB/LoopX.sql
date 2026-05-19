-- MariaDB dump 10.19  Distrib 10.4.27-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: loopx_db
-- ------------------------------------------------------
-- Server version	10.4.27-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `brands`
--

DROP TABLE IF EXISTS `brands`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `brands` (
  `brand_id` int(11) NOT NULL AUTO_INCREMENT,
  `brand_name` varchar(100) NOT NULL,
  `country_origin` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`brand_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `brands`
--

LOCK TABLES `brands` WRITE;
/*!40000 ALTER TABLE `brands` DISABLE KEYS */;
INSERT INTO `brands` VALUES (1,'Rolex','Switzerland'),(2,'Omega','Switzerland'),(3,'Patek Philippe','Switzerland'),(4,'Audemars Piguet','Switzerland'),(5,'Cartier','France');
/*!40000 ALTER TABLE `brands` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `concierges`
--

DROP TABLE IF EXISTS `concierges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `concierges` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(150) DEFAULT NULL,
  `expertise_area` varchar(100) DEFAULT NULL,
  `years_experience` int(11) DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `concierges_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `concierges`
--

LOCK TABLES `concierges` WRITE;
/*!40000 ALTER TABLE `concierges` DISABLE KEYS */;
INSERT INTO `concierges` VALUES (7,'Mahmoud El-Gazzar','Swiss Movements',20),(8,'Dina El-Sherif','Gem-setting',12),(9,'Hisham Kamel','French Design',18),(10,'Nour El-Din','Monster-proof builds',5);
/*!40000 ALTER TABLE `concierges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `customers` (
  `user_id` int(11) NOT NULL,
  `full_name` varchar(150) DEFAULT NULL,
  `loyalty_tier` enum('Silver','Gold','Platinum') DEFAULT 'Silver',
  `total_spent` decimal(15,2) DEFAULT 0.00,
  PRIMARY KEY (`user_id`),
  CONSTRAINT `customers_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'Mohamed Ahmed','Platinum',85000.00),(2,'Ahmed Mahmoud','Platinum',250000.00),(3,'Sarah Ibrahim','Gold',45000.00),(4,'Youssef Mansour','Silver',12000.00);
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `order_items`
--

DROP TABLE IF EXISTS `order_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `order_items` (
  `item_id` int(11) NOT NULL AUTO_INCREMENT,
  `order_id` int(11) DEFAULT NULL,
  `watch_id` int(11) DEFAULT NULL,
  `price` float DEFAULT NULL,
  PRIMARY KEY (`item_id`),
  KEY `order_id` (`order_id`),
  KEY `watch_id` (`watch_id`),
  CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`order_id`) ON DELETE CASCADE,
  CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`watch_id`) REFERENCES `watches` (`watch_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `order_items`
--

LOCK TABLES `order_items` WRITE;
/*!40000 ALTER TABLE `order_items` DISABLE KEYS */;
INSERT INTO `order_items` VALUES (1,1,1,15500),(2,2,3,145000);
/*!40000 ALTER TABLE `order_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `orders`
--

DROP TABLE IF EXISTS `orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `orders` (
  `order_id` int(11) NOT NULL AUTO_INCREMENT,
  `customer_id` int(11) DEFAULT NULL,
  `order_date` datetime DEFAULT current_timestamp(),
  `total_amount` decimal(15,2) DEFAULT NULL,
  `status` enum('Pending','Authenticating','Shipped','Delivered') DEFAULT 'Pending',
  `payment_method` enum('Credit Card','Bank Transfer','Cash','Crypto') DEFAULT 'Bank Transfer',
  PRIMARY KEY (`order_id`),
  KEY `orders_ibfk_1` (`customer_id`),
  CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `orders`
--

LOCK TABLES `orders` WRITE;
/*!40000 ALTER TABLE `orders` DISABLE KEYS */;
INSERT INTO `orders` VALUES (1,1,'2026-03-02 15:56:20',15500.00,'Delivered','Bank Transfer'),(2,2,'2026-03-02 15:56:20',145000.00,'Authenticating','Bank Transfer'),(3,3,'2026-03-02 15:56:20',7600.00,'Shipped','Crypto');
/*!40000 ALTER TABLE `orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `users` (
  `user_id` int(11) NOT NULL AUTO_INCREMENT,
  `full_name` varchar(150) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `user_type` enum('Customer','Concierge','Admin') DEFAULT 'Customer',
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Mohamed Ahmed','mohamed.ahmed@loopx.com','2','+441234567','Customer'),(2,'Ahmed Mahmoud','ahmed.mahmoud@loopx.com','4','+198765432','Customer'),(3,'Sarah Ibrahim','sarah.ibrahim@loopx.com','3','+112233445','Customer'),(4,'Youssef Mansour','youssef.mansour@loopx.com','2','+155566677','Customer'),(5,'Mariam Hassan','mariam.hassan@loopx.com','3','+449998887','Customer'),(6,'Tarek Abdelrahman','tarek.abdelrahman@loopx.com','2','+417812345','Concierge'),(7,'Mahmoud El-Gazzar','mahmoud.el-gazzar@loopx.com','2','+417855544','Concierge'),(8,'Dina El-Sherif','dina.el-sherif@loopx.com','1','+417899900','Concierge'),(9,'Hisham Kamel','hisham.kamel@loopx.com','1','+417877711','Concierge'),(10,'Nour El-Din','nour.el-din@loopx.com','1','+417800099','Concierge');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Temporary table structure for view `view_concierge_staff`
--

DROP TABLE IF EXISTS `view_concierge_staff`;
/*!50001 DROP VIEW IF EXISTS `view_concierge_staff`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_concierge_staff` AS SELECT
 1 AS `concierge_id`,
  1 AS `full_name`,
  1 AS `email`,
  1 AS `phone` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `view_customer_profiles`
--

DROP TABLE IF EXISTS `view_customer_profiles`;
/*!50001 DROP VIEW IF EXISTS `view_customer_profiles`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_customer_profiles` AS SELECT
 1 AS `user_id`,
  1 AS `full_name`,
  1 AS `email`,
  1 AS `loyalty_tier`,
  1 AS `total_spent`,
  1 AS `phone` */;
SET character_set_client = @saved_cs_client;

--
-- Temporary table structure for view `view_user_auth`
--

DROP TABLE IF EXISTS `view_user_auth`;
/*!50001 DROP VIEW IF EXISTS `view_user_auth`*/;
SET @saved_cs_client     = @@character_set_client;
SET character_set_client = utf8;
/*!50001 CREATE VIEW `view_user_auth` AS SELECT
 1 AS `user_id`,
  1 AS `full_name`,
  1 AS `email`,
  1 AS `password`,
  1 AS `user_type`,
  1 AS `customer_id`,
  1 AS `concierge_id` */;
SET character_set_client = @saved_cs_client;

--
-- Table structure for table `watch_specs`
--

DROP TABLE IF EXISTS `watch_specs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `watch_specs` (
  `watch_id` int(11) NOT NULL,
  `movement` enum('Automatic','Manual','Quartz') DEFAULT NULL,
  `case_material` varchar(50) DEFAULT NULL,
  `water_resistance_m` int(11) DEFAULT NULL,
  `crystal_type` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`watch_id`),
  CONSTRAINT `watch_specs_ibfk_1` FOREIGN KEY (`watch_id`) REFERENCES `watches` (`watch_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `watch_specs`
--

LOCK TABLES `watch_specs` WRITE;
/*!40000 ALTER TABLE `watch_specs` DISABLE KEYS */;
INSERT INTO `watch_specs` VALUES (1,'Automatic','Oystersteel',300,'Sapphire'),(2,'Manual','Stainless Steel',50,'Hesalite'),(3,'Automatic','Steel',120,'Sapphire'),(4,'Automatic','Stainless Steel',50,'Sapphire'),(5,'Automatic','18K Rose Gold and Diamonds',50,'Mineral');
/*!40000 ALTER TABLE `watch_specs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `watches`
--

DROP TABLE IF EXISTS `watches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `watches` (
  `watch_id` int(11) NOT NULL AUTO_INCREMENT,
  `brand_id` int(11) DEFAULT NULL,
  `model_name` varchar(100) NOT NULL,
  `reference_number` varchar(50) DEFAULT NULL,
  `price` decimal(15,2) NOT NULL,
  `watch_condition` enum('New','Pre-owned','Vintage') DEFAULT 'New',
  `stock_count` int(11) DEFAULT 1,
  PRIMARY KEY (`watch_id`),
  UNIQUE KEY `reference_number` (`reference_number`),
  KEY `brand_id` (`brand_id`),
  CONSTRAINT `watches_ibfk_1` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`brand_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `watches`
--

LOCK TABLES `watches` WRITE;
/*!40000 ALTER TABLE `watches` DISABLE KEYS */;
INSERT INTO `watches` VALUES (1,1,'Submariner Date','126610LN',15500.00,'New',3),(2,2,'Speedmaster Moonwatch','310.30.42',7600.00,'New',5),(3,3,'Nautilus 5711','5711/1A',145000.00,'Pre-owned',1),(4,4,'Royal Oak','15500ST',55000.00,'Vintage',1),(5,5,'Tank Louis Cartier','WGTA0011',13200.00,'New',2);
/*!40000 ALTER TABLE `watches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Final view structure for view `view_concierge_staff`
--

/*!50001 DROP VIEW IF EXISTS `view_concierge_staff`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_concierge_staff` AS select `co`.`user_id` AS `concierge_id`,`u`.`full_name` AS `full_name`,`u`.`email` AS `email`,`u`.`phone` AS `phone` from (`concierges` `co` join `users` `u` on(`co`.`user_id` = `u`.`user_id`)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `view_customer_profiles`
--

/*!50001 DROP VIEW IF EXISTS `view_customer_profiles`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_customer_profiles` AS select `u`.`user_id` AS `user_id`,`u`.`full_name` AS `full_name`,`u`.`email` AS `email`,`c`.`loyalty_tier` AS `loyalty_tier`,`c`.`total_spent` AS `total_spent`,`u`.`phone` AS `phone` from (`users` `u` join `customers` `c` on(`u`.`user_id` = `c`.`user_id`)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `view_user_auth`
--

/*!50001 DROP VIEW IF EXISTS `view_user_auth`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `view_user_auth` AS select `u`.`user_id` AS `user_id`,`u`.`full_name` AS `full_name`,`u`.`email` AS `email`,`u`.`password` AS `password`,`u`.`user_type` AS `user_type`,`c`.`user_id` AS `customer_id`,`co`.`user_id` AS `concierge_id` from ((`users` `u` left join `customers` `c` on(`u`.`user_id` = `c`.`user_id`)) left join `concierges` `co` on(`u`.`user_id` = `co`.`user_id`)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-03-18 15:41:10
