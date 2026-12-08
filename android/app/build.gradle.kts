plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val run = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "com.sherrbyte.sherri"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.sherrbyte.sherri"
        minSdk = 26
        targetSdk = 35
        versionCode = run
        versionName = "0.1.$run"
    }

    // Preview builds only. Play Store releases will use a private upload key kept out of the repo.
    signingConfigs {
        create("preview") {
            storeFile = file("sherr-dev.keystore")
            storePassword = "sherrdev"
            keyAlias = "sherr"
            keyPassword = "sherrdev"
        }
    }
    buildTypes {
        getByName("debug") { signingConfig = signingConfigs.getByName("preview") }
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("preview")
        }
    }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}
