#!/bin/bash

echo "🔧 Fixing MySQL Connection"
echo "=========================="

echo ""
echo "Option 1: Try connecting with sudo (recommended)"
echo "Run this command and then follow the steps below:"
echo ""
echo "sudo mysql"
echo ""
echo "Then in MySQL, run these commands:"
echo "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY 'admin123';"
echo "FLUSH PRIVILEGES;"
echo "CREATE DATABASE recruit_hub;"
echo "EXIT;"
echo ""

echo "Option 2: If sudo doesn't work, try:"
echo "mysql -u root -p"
echo "(Press Enter if no password, or enter your password)"
echo ""

echo "Option 3: Reset MySQL completely:"
echo "brew services stop mysql"
echo "brew uninstall mysql"
echo "brew install mysql"
echo "brew services start mysql"
echo ""

echo "After fixing MySQL, update the backend/.env file:"
echo "DB_PASSWORD=admin123"
echo ""

echo "Then test with:"
echo "cd backend && node test-connection.js"
