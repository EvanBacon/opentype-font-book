require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name = 'ExpoGeistMonoHighlight'
  s.version        = package['version']
  s.summary        = package['description']
  s.description    = package['description']
  s.license        = 'MIT'
  s.author         = 'Evan Bacon'
  s.homepage       = 'https://github.com/EvanBacon/geist-mono-highlight-expo'
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'CoreText', 'CoreGraphics', 'UIKit', 'Foundation'
  s.libraries  = 'c++'

  s.source_files =
    '*.{h,m,mm,swift}',
    'cpp/*.{h,hpp,cpp}',
    'vendor/harfbuzz/harfbuzz.cc',
    'vendor/brotli/common/*.{h,c}',
    'vendor/brotli/dec/*.{h,c}',
    'vendor/woff2/src/*.{h,cc}'
  s.public_header_files = 'GMHShaper.h'
  s.preserve_paths = 'vendor/harfbuzz/**/*', 'vendor/brotli/**/*', 'vendor/woff2/**/*', 'cpp/**/*'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'HEADER_SEARCH_PATHS' => '"$(PODS_TARGET_SRCROOT)/vendor/harfbuzz" "$(PODS_TARGET_SRCROOT)/vendor/brotli/include" "$(PODS_TARGET_SRCROOT)/vendor/woff2/include" "$(PODS_TARGET_SRCROOT)/vendor/woff2/src" "$(PODS_TARGET_SRCROOT)/cpp"',
    'GCC_OPTIMIZATION_LEVEL' => '2'
  }
end
