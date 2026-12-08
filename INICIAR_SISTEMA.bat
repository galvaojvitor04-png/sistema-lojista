@echo off
title LojistaPro - Iniciando Sistema...
chcp 65001 > nul
cls
echo ====================================================
echo   LojistaPro - Sistema de Gestao e Frente de Caixa
echo ====================================================
echo.
echo Iniciando servidor local na porta 3000...
echo O seu navegador sera aberto automaticamente.
echo.
echo Para fechar o sistema, basta fechar esta janela.
echo ====================================================
echo.

start "" "http://localhost:3000"
node server.js
pause
