@echo off
title LojistaPRO - Servidor PHP
chcp 65001 > nul
cls
echo ====================================================
echo   LojistaPRO - Modo Servidor PHP + Integracao C#
echo ====================================================
echo.

set PHP_BIN=php

where php >nul 2>nul
if errorlevel 1 (
    if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\php.exe" (
        set "PHP_BIN=%LOCALAPPDATA%\Microsoft\WinGet\Links\php.exe"
    ) else if exist "%LOCALAPPDATA%\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe" (
        set "PHP_BIN=%LOCALAPPDATA%\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"
    ) else if exist "C:\xampp\php\php.exe" (
        set "PHP_BIN=C:\xampp\php\php.exe"
    ) else if exist "C:\php\php.exe" (
        set "PHP_BIN=C:\php\php.exe"
    ) else (
        echo ERRO: PHP nao encontrado no sistema!
        echo Instale o PHP 8+ ^(ou XAMPP^) para executar neste modo.
        echo Dica: no PowerShell voce pode instalar com: winget install PHP.PHP.8.3
        echo.
        pause
        exit /b 1
    )
)

echo Usando PHP: %PHP_BIN%
echo Iniciando servidor em http://127.0.0.1:3000 ...
echo Para encerrar, feche esta janela.
echo ====================================================
echo.

start "" "http://127.0.0.1:3000"
"%PHP_BIN%" -S 127.0.0.1:3000 -t "%~dp0public" "%~dp0php\router.php"
pause
