@echo off
rem Axure toolkit for installed Windows runtimes.
setlocal
set "ROOT=%~dp0.."
for %%I in ("%ROOT%") do set "ROOT=%%~fI"
set "PYTHONUTF8=1"
if not defined AXURE_BLANK_TEMPLATE_RP9 if exist "%ROOT%\data\blank-rp9.rp" set "AXURE_BLANK_TEMPLATE_RP9=%ROOT%\data\blank-rp9.rp"
if not defined AXURE_BLANK_TEMPLATE_RP11 if exist "%ROOT%\data\blank-rp11.rp" set "AXURE_BLANK_TEMPLATE_RP11=%ROOT%\data\blank-rp11.rp"
if not defined AXURE_TARGET_VERSION set "AXURE_TARGET_VERSION=9"
node "%ROOT%\bin\axure-cli.mjs" %*
endlocal & exit /b %errorlevel%
