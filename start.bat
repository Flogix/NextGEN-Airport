@echo off
color 0b
title NXGen-Airport - Manager

:MENU
cls
echo ===================================================
echo             NXGEN-AIRPORT MANAGER
echo ===================================================
echo.
echo 1. Demarrer le systeme (Installe les dependances si besoin)
echo 2. Nettoyer le projet (Supprime node_modules pour le partage)
echo 3. Quitter
echo.
set /p choice="Choisissez une option (1-3): "

if "%choice%"=="1" goto START_APP
if "%choice%"=="2" goto CLEAN_APP
if "%choice%"=="3" goto EXIT

goto MENU

:START_APP
cls
echo ===================================================
echo      LANCEMENT UNIFIE DU SYSTEME NXGEN-AIRPORT
echo ===================================================

echo [Verification] Dependances du lanceur (racine)...
if not exist node_modules (
    echo Installation de concurrently...
    call npm install
)

echo [Verification] Dependances du frontend (React)...
if not exist nxgen-frontend\node_modules (
    echo Installation des modules React...
    cd nxgen-frontend
    call npm install
    cd ..
)

echo.
echo Demarrage de tous les services dans ce terminal...
echo Appuyez sur Ctrl+C pour tout arreter.
echo.
call npm start
echo.
pause
goto MENU

:CLEAN_APP
cls
echo ===================================================
echo          NETTOYAGE DU PROJET (PARTAGE)
echo ===================================================
echo Suppression du dossier node_modules a la racine...
if exist node_modules rmdir /s /q node_modules

echo Suppression du dossier node_modules dans nxgen-frontend...
if exist nxgen-frontend\node_modules rmdir /s /q nxgen-frontend\node_modules

echo Suppression du dossier dist (build frontend)...
if exist nxgen-frontend\dist rmdir /s /q nxgen-frontend\dist

echo.
echo Nettoyage termine ! Le projet est pret a etre partage.
echo Il ne pese plus que quelques Mo (hors videos).
echo.
pause
goto MENU

:EXIT
exit
