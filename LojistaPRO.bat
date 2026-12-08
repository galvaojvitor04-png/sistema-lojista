@echo off
title LojistaPRO - Sistema de Gestao para Varejo
chcp 65001 > nul
cls
echo ====================================================
echo   LojistaPRO - Sistema de Gestao e Frente de Caixa
echo ====================================================
echo.
echo Iniciando o sistema na porta 3000...
echo O navegador sera aberto automaticamente.
echo.
echo Para fechar o sistema, basta fechar esta janela.
echo ====================================================
echo.

start "" "http://localhost:3000"
node "%~dp0LojistaPRO.js"
pause
