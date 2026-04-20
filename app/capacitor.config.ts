import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
	appId: 'com.example.vnschedulegame',
	appName: 'VN Schedule Game',
	webDir: 'build',
	server: {
		androidScheme: 'https'
	},
	plugins: {
		CapacitorSQLite: {
			iosDatabaseLocation: 'Library/CapacitorDatabase',
			iosIsEncryption: false,
			iosKeychainPrefix: 'vn-schedule-game',
			iosBiometric: {
				biometricAuth: false,
				biometricTitle: 'Authenticate to open the local database'
			},
			androidIsEncryption: false,
			androidBiometric: {
				biometricAuth: false,
				biometricTitle: 'Authenticate to open the local database',
				biometricSubTitle: 'Use biometrics to continue'
			},
			electronIsEncryption: false,
			electronWindowsLocation: 'C:\\ProgramData\\CapacitorDatabases',
			electronMacLocation: 'Databases',
			electronLinuxLocation: 'Databases'
		}
	}
};

export default config;
