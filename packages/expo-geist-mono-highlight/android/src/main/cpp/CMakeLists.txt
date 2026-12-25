cmake_minimum_required(VERSION 3.18.1)
project(gmh_shaper LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

set(VENDOR_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../../../ios/vendor")
set(HB_DIR "${VENDOR_DIR}/harfbuzz")
set(BROTLI_DIR "${VENDOR_DIR}/brotli")
set(WOFF2_DIR "${VENDOR_DIR}/woff2")
set(CORE_DIR "${CMAKE_CURRENT_SOURCE_DIR}/../../../../ios/cpp")

file(GLOB BROTLI_COMMON_SRCS "${BROTLI_DIR}/common/*.c")
file(GLOB BROTLI_DEC_SRCS "${BROTLI_DIR}/dec/*.c")
file(GLOB WOFF2_SRCS "${WOFF2_DIR}/src/*.cc")

add_library(gmh_shaper SHARED
  gmh_jni.cpp
  "${CORE_DIR}/GMHShaperCore.cpp"
  "${HB_DIR}/harfbuzz.cc"
  ${BROTLI_COMMON_SRCS}
  ${BROTLI_DEC_SRCS}
  ${WOFF2_SRCS}
)

target_include_directories(gmh_shaper PRIVATE
  "${HB_DIR}"
  "${BROTLI_DIR}/include"
  "${WOFF2_DIR}/include"
  "${WOFF2_DIR}/src"
  "${CORE_DIR}"
)

# Do not define HB_NO_MT: fonts are parsed and shaped on several threads, which share HarfBuzz's
# lazily initialized globals. Do not define HAVE_CORETEXT either, not even to 0 (it is `#ifdef`ed).

target_compile_options(gmh_shaper PRIVATE
  -O2
  -Wno-unused-parameter
  -Wno-missing-field-initializers
)

target_link_libraries(gmh_shaper
  android
  log
)
