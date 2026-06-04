@echo off
:: Esperar un par de segundos para estabilizar la conexion de red (opcional)
timeout /t 2 /nobreak >nul
:: Iniciar el servidor de produccion usando los modulos instalados
start /B npx tsx server.ts
:: Esperar a que el servidor Express inicie en el puerto 3000
timeout /t 3 /nobreak >nul
:: Abrir el navegador del usuario en pantalla completa
start http://localhost:3000
exit
