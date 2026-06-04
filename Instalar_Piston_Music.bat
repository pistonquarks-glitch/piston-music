@echo off
TITLE Piston Music Universal - Instalador Gratuito
COLOR 0B
echo ========================================================
echo       PISTON MUSIC UNIVERSAL - FREE EDITION SETUP
echo ========================================================
echo.
echo Verificando dependencias del sistema...

:: Comprobar Node.js
node -v >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js no esta instalado.
    echo Por favor, instala Node.js (https://nodejs.org) y vuelve a ejecutar este instalador.
    pause
    exit /b
)

echo [OK] Node.js detectado.
echo Instalando modulos internos (esto tomara un minuto)...
call npm install --omit=dev --silent
echo [OK] Modulos instalados.

echo Creando acceso directo en el Escritorio...
set SCRIPT="%TEMP%\CreateShortcut.vbs"
echo Set oWS = WScript.CreateObject("WScript.Shell") > %SCRIPT%
echo sLinkFile = "%USERPROFILE%\Desktop\Piston Music.lnk" >> %SCRIPT%
echo Set oLink = oWS.CreateShortcut(sLinkFile) >> %SCRIPT%
echo oLink.TargetPath = "%~dp0Lanzador_Invisible.vbs" >> %SCRIPT%
echo oLink.WorkingDirectory = "%~dp0" >> %SCRIPT%
echo oLink.Description = "Sinfonia Hexagonal - Piston Music" >> %SCRIPT%
echo oLink.IconLocation = "shell32.dll, 283" >> %SCRIPT%
echo oLink.Save >> %SCRIPT%
cscript /nologo %SCRIPT%
del %SCRIPT%

echo ========================================================
echo [COMPLETADO] Instalacion finalizada con exito.
echo Tienes un nuevo icono en tu Escritorio llamado "Piston Music".
echo ========================================================
pause
