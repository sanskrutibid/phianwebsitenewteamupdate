@echo off
start "Phian Mail Server" cmd /k "cd server && npm install && npm start"
start "Phian Website" cmd /k "npm install && npm start"
