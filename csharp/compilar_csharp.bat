@echo off
title Compilar Modulo C# - LojistaPRO
chcp 65001 > nul
echo Compilando modulo C# (.NET Framework 4.0+)...

set CSC64=C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe
set CSC32=C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe

if exist "%CSC64%" (
    set CSC=%CSC64%
) else if exist "%CSC32%" (
    set CSC=%CSC32%
) else (
    echo ERRO: Compilador csc.exe do .NET Framework 4 nao encontrado.
    pause
    exit /b 1
)

"%CSC%" /nologo /target:winexe /out:"%~dp0..\LojistaPRO.exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll "%~dp0LojistaPRO.cs"
if errorlevel 1 exit /b 1

"%CSC%" /nologo /target:exe /out:"%~dp0LojistaPRO.Bridge.exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll "%~dp0LojistaPRO.cs"
if errorlevel 1 exit /b 1

echo.
echo Compilacao concluida com sucesso!
echo - LojistaPRO.exe (Painel Desktop Windows C#)
echo - csharp\LojistaPRO.Bridge.exe (Integracao CLI/API com Node.js)
pause
