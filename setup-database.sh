#!/bin/bash

echo "🔧 Setting up Recruit Hub Database"
echo "=================================="

echo ""
echo "Step 1: Connect to MySQL and create database"
echo "Please run the following commands in your terminal:"
echo ""
echo "mysql -u root -p"
echo ""
echo "Then in MySQL, run:"
echo "CREATE DATABASE recruit_hub;"
echo "SHOW DATABASES;"
echo "EXIT;"
echo ""

echo "Step 2: Test the connection"
echo "After creating the database, run:"
echo "cd backend && node test-connection.js"
echo ""

echo "Step 3: Start the backend"
echo "If the test passes, run:"
echo "cd backend && npm run dev"
echo ""

echo "Alternative: If you don't have a MySQL password set:"
echo "1. Run: mysql_secure_installation"
echo "2. Follow the prompts to set a root password"
echo "3. Then create the database as shown above"
