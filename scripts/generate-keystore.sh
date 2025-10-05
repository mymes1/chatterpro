#!/bin/bash

# Script to generate Android keystore for release signing
# This keystore is required to sign your APK for Google Play Store

echo "🔐 Generating Android Keystore for Chatter Pro"
echo ""
echo "⚠️  IMPORTANT: Keep your keystore file and passwords safe!"
echo "   If you lose them, you cannot update your app on Play Store."
echo ""

# Prompt for keystore details
read -p "Enter keystore filename (default: chatter-pro.keystore): " KEYSTORE_NAME
KEYSTORE_NAME=${KEYSTORE_NAME:-chatter-pro.keystore}

read -p "Enter key alias (default: chatter-pro-key): " KEY_ALIAS
KEY_ALIAS=${KEY_ALIAS:-chatter-pro-key}

read -sp "Enter keystore password (minimum 6 characters): " KEYSTORE_PASSWORD
echo ""
read -sp "Confirm keystore password: " KEYSTORE_PASSWORD_CONFIRM
echo ""

if [ "$KEYSTORE_PASSWORD" != "$KEYSTORE_PASSWORD_CONFIRM" ]; then
    echo "❌ Passwords do not match. Exiting."
    exit 1
fi

read -sp "Enter key password (can be same as keystore password): " KEY_PASSWORD
echo ""

read -p "Enter your full name: " FULL_NAME
read -p "Enter your organization (optional): " ORGANIZATION
read -p "Enter your city: " CITY
read -p "Enter your state/province: " STATE
read -p "Enter your country code (e.g., US, UK, IN): " COUNTRY

# Generate the keystore
echo ""
echo "🔨 Generating keystore..."

keytool -genkeypair -v \
  -keystore "$KEYSTORE_NAME" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -storepass "$KEYSTORE_PASSWORD" \
  -keypass "$KEY_PASSWORD" \
  -dname "CN=$FULL_NAME, O=$ORGANIZATION, L=$CITY, ST=$STATE, C=$COUNTRY"

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Keystore generated successfully: $KEYSTORE_NAME"
    echo ""
    echo "📝 Save these details securely:"
    echo "   Keystore file: $KEYSTORE_NAME"
    echo "   Key alias: $KEY_ALIAS"
    echo "   Keystore password: [hidden]"
    echo "   Key password: [hidden]"
    echo ""
    echo "🔒 Next steps:"
    echo "   1. Move $KEYSTORE_NAME to android/app/ directory"
    echo "   2. Add signing config to android/app/build.gradle"
    echo "   3. For CI/CD: Convert keystore to base64 and add to GitHub Secrets"
    echo "      Base64 command: base64 -i $KEYSTORE_NAME | tr -d '\n'"
    echo ""
    echo "⚠️  BACKUP: Store this keystore in a secure location!"
    echo "   Consider using a password manager or secure cloud storage."
else
    echo "❌ Failed to generate keystore"
    exit 1
fi
