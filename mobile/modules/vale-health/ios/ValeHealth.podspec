Pod::Spec.new do |s|
  s.name = 'ValeHealth'
  s.version = '0.3.0'
  s.summary = 'Read-only Apple Health activity totals for ValeFit'
  s.description = s.summary
  s.author = 'ValeFit'
  s.homepage = 'https://github.com/sanjay-premkumar/ValeFit'
  s.license = { :type => 'Proprietary' }
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { :git => s.homepage + '.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'HealthKit'
  s.source_files = '**/*.swift'
end
