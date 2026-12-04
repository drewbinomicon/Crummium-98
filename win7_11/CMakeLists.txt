cmake_minimum_required(VERSION 3.20)
project(Crummium98_Win7_11 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Target Windows 7 SP1 (0x0601) minimum so the same binary runs on Win7 -> Win11
add_compile_definitions(WINVER=0x0601 _WIN32_WINNT=0x0601 UNICODE _UNICODE)

add_executable(crummium98 WIN32
    crummium98_win7_11.cpp
    crummium98.rc
    win98_chrome.h
    crummy_search.h
)

# Static CRT + minimum binary size (~140 KB)
if(MSVC)
    set_property(TARGET crummium98 PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded")
    target_compile_options(crummium98 PRIVATE /O1 /Os /GL)
    target_link_options(crummium98 PRIVATE /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01)
endif()

# Point WEBVIEW2_SDK_DIR to extracted Microsoft.Web.WebView2 NuGet folder
set(WEBVIEW2_SDK_DIR "${CMAKE_SOURCE_DIR}/webview2" CACHE PATH "WebView2 SDK root")
target_include_directories(crummium98 PRIVATE "${WEBVIEW2_SDK_DIR}/build/native/include")
target_link_libraries(crummium98 PRIVATE
    "${WEBVIEW2_SDK_DIR}/build/native/x64/WebView2LoaderStatic.lib"
    user32 gdi32 comctl32 ole32 oleaut32 shell32 shlwapi version uuid psapi advapi32 wininet
)

# Standalone Pure Win32 C++ Setup Wizard (Crummium98Setup.exe)
add_executable(Crummium98Setup WIN32
    crummium98_setup.cpp
    crummium98_setup.rc
    win98_chrome.h
)
add_dependencies(Crummium98Setup crummium98)
if(MSVC)
    set_property(TARGET Crummium98Setup PROPERTY MSVC_RUNTIME_LIBRARY "MultiThreaded")
    target_compile_options(Crummium98Setup PRIVATE /O1 /Os /GL)
    target_link_options(Crummium98Setup PRIVATE /LTCG /OPT:REF /OPT:ICF /SUBSYSTEM:WINDOWS,6.01)
endif()
target_link_libraries(Crummium98Setup PRIVATE
    user32 gdi32 comctl32 ole32 shell32 uuid psapi advapi32
)
