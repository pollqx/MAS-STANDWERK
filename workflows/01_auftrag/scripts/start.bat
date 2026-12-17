@echo off

SET "JDK_ROOT=C:\Program Files\Java\OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2"
if exist "%JDK_ROOT%\bin\java.exe" (
    SET "JAVA_HOME=%JDK_ROOT%"
) else (
    for /d %%D in ("%JDK_ROOT%\*") do (
        if exist "%%~fD\bin\java.exe" SET "JAVA_HOME=%%~fD"
    )
)
SET "PATH=%JAVA_HOME%\bin;%PATH%"

REM Optional lokal in IntelliJ (Edit Configurations) setzen: GOOGLE_MAPS_API_KEY=dein_key

SET BASEDIR=%~dp0
SET EXECUTABLE=%BASEDIR%internal\run.bat

IF [%~1]==[] GOTO StartDetached

SET CMD_LINE_ARGS=
:setArgs
IF [%~1]==[] GOTO StartWithArguments
SET CMD_LINE_ARGS=%CMD_LINE_ARGS% %1
SHIFT
GOTO setArgs

:StartDetached
call "%EXECUTABLE%" start --detached
timeout /t 10 /nobreak > NUL
start http://localhost:8080/camunda-welcome/index.html
GOTO Done

:StartWithArguments
call "%EXECUTABLE%" start %CMD_LINE_ARGS%

:Done