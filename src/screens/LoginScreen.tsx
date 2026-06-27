import React, { useEffect, useState } from 'react';
import { CheckServer } from '../security/CheckServer';
import { Version } from '../version/Version';
import {
  View,
  Text,
  TextInput,
  Image,
  ScrollView, 
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView, 
  Platform,
  ToastAndroid,
  Alert,
  ActivityIndicator,
} from 'react-native';
import {
  PROTOCOL,
  HOST,
  NEXT_PUBLIC_GET_META,
  NEXT_PUBLIC_POST_LOGIN,
  NEXT_PUBLIC_POST_REQUEST_CHANGE_PASSWORD,
  NEXT_PUBLIC_GET_CTGI_LOGO,
  NEXT_PUBLIC_GET_ANDROID_VERSION
} from '@env';
import RNFS from 'react-native-fs';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import AsyncStorage from '@react-native-async-storage/async-storage';

type LoginScreenNavigationProp =
  NativeStackNavigationProp<RootStackParamList, 'LoginScreen'>;

export default function LoginScreen() {
  const navigation = useNavigation<LoginScreenNavigationProp>();

  const [set_version_data, setVersiondata] = useState("{}");  
  const [my_request_change_password, setRequestchangepassword] =useState(false);
  const [my_request_loading, setRequestloading] = useState(false);

  const [my_title, setTitle] = useState('');
  const [my_logo, setLogo] = useState('');
  const [my_theme, setTheme] = useState('');
  const [my_username, setUsername] = useState('');
  const [my_password, setPassword] = useState('');
 
  const [statusCode, setStatusCode] = useState<number | null>(null);
 
const get_verson = async () => {    
 
  try { 
    const response = await fetch(    
      `${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_ANDROID_VERSION}`,
      { method: 'GET' }  
    );  
    const json = await response.json();  
    if (response.status === 200) {
      setVersiondata(JSON.stringify(json))
    }
  } catch (error) {  

  }
};
 

const get_meta = async () => {
  try {
    const response = await fetch(
      `${PROTOCOL}${HOST}${NEXT_PUBLIC_GET_META}`,
      { method: 'GET' }
    );
    const json = await response.json();

    if (response.status === 200) {
      setTitle(json.title);
      setTheme(json.theme_color);
      setStatusCode(response.status);

      // --- SMART LOGO DOWNLOAD/UPDATE LOGIC ---
      const remoteLogoUrl = json.mobile_app_icon;
      const localPath = `${RNFS.DocumentDirectoryPath}/app_logo_local.png`;
      
      // 1. Kunin ang huling URL na matagumpay nating na-save
      const lastSavedUrl = await AsyncStorage.getItem('last_logo_url');
      const fileExists = await RNFS.exists(localPath);

      // 2. I-check kung kailangan mag-download (kung wala pa yung file O kung nagbago ang URL)
      if (!fileExists || lastSavedUrl !== remoteLogoUrl) {
        try {
          const download = RNFS.downloadFile({
            fromUrl: remoteLogoUrl,
            toFile: localPath,
          });

          await download.promise;
          
          // I-update ang reference URL sa storage
          await AsyncStorage.setItem('last_logo_url', remoteLogoUrl);
          
          // Dagdagan ng timestamp (?t=...) para hindi i-cache ng Android ang lumang image view
          setLogo(`file://${localPath}?t=${new Date().getTime()}`);
        } catch (downloadError) {
          console.log("Download failed, using old local if exists");
          if (fileExists) setLogo(`file://${localPath}`);
        }
      } else {
        // Eksakto pa rin ang URL, gamitin ang local version agad
        setLogo(`file://${localPath}`);
      } 

      get_verson();
    }
  } catch (error) {
    console.log("Offline or Server Error:", error);
    setStatusCode(0);

    // --- OFFLINE FALLBACK ---
    // Kapag walang internet, subukang kunin ang huling gumaganang local logo
    const localPath = `${RNFS.DocumentDirectoryPath}/app_logo_local.png`;
    const fileExists = await RNFS.exists(localPath);
    
    if (fileExists) {
      setLogo(`file://${localPath}`);
    }
  }
};
   
useEffect(() => { 
  get_meta();
}, []); 


  const showToast = (message: string) => {
    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert('Notification', message);
    }
  };



  const login = async () => {
    if (!my_username || !my_password) {
      showToast('Please fill in both fields');
      return;
    }
 
    try {
      const response = await fetch(
        `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_LOGIN}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            user_name: my_username,
            password: my_password,
          }),
        }
      );

      const json = await response.json();

      if (response.status === 200 && json.token) {
        await AsyncStorage.setItem('token', json.token);
        showToast('Login successful!');
        navigation.navigate('MainScreen');
      } else {
        showToast(json?.Message || 'Invalid credentials');
      }
    } catch (error) {
      showToast('Something went wrong. Please try again.');
    }
  };

  /* ================= REQUEST NEW PASSWORD ================= */
  const request_new_password = async () => {
    if (!my_username) {
      showToast('Email should not be empty');
      return;
    }

    setRequestloading(true);

    try {
      const response = await fetch(
        `${PROTOCOL}${HOST}${NEXT_PUBLIC_POST_REQUEST_CHANGE_PASSWORD}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: my_username,
          }),
        }
      );

      const json = await response.json();

      if (response.status === 200) {
        showToast(json.Message || 'Request sent successfully');
        setRequestchangepassword(false);
      } else {
        showToast(json.Message || 'Request failed');
      }
    } catch (error) {
      showToast('Something went wrong. Please try again.');
    } finally {
      setRequestloading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}> 
   {/* Server Status Check Section */}
    {/* module: Connectivity Handler
      desc: Validates server response; displays error or maintenance screen if statusCode is not 200
      date created: 2025-03-06
      created by: Carlo Parungao
    */}
    {statusCode !== 200 && (
      <CheckServer 
        status_code={statusCode} 
        onRetry={get_meta}   
      />
    )}
      <Version
        data={JSON.parse(set_version_data)} 
      />
    {statusCode === 200 && (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 20}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { backgroundColor: my_theme || '#000' },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {my_logo && (
          <Image source={{ uri: my_logo }} style={styles.logo} />
        )}

        {!my_request_change_password ? (
          /* ================= LOGIN ================= */
          <View style={styles.formContainer}>
            <Text style={styles.title}>{my_title}</Text>

            <TextInput
              style={styles.input}
              placeholder="Username"
              value={my_username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Password"
              value={my_password}
              secureTextEntry
              onChangeText={setPassword}
            />

            <TouchableOpacity
              onPress={() => setRequestchangepassword(true)}
            >
              <Text style={styles.forgot}>Forgot password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={login}
            >
              <Text style={styles.primaryButtonText}>LOGIN</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ============ RESET PASSWORD ============ */
          <View style={styles.formContainer}>
            <Text style={styles.subtitle}>Reset Password</Text>

            <TextInput
              style={styles.input}
              placeholder="Email"
              value={my_username}
              onChangeText={setUsername}
              autoCapitalize="none"
              editable={!my_request_loading}
            />

            <TouchableOpacity
              style={[
                styles.primaryButton,
                my_request_loading && { opacity: 0.6 },
              ]}
              disabled={my_request_loading}
              onPress={request_new_password}
            >
              {my_request_loading ? (
                <ActivityIndicator color="red" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  REQUEST NEW PASSWORD
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.primaryButton,
                my_request_loading && { opacity: 0.6 },
              ]}
              disabled={my_request_loading}
              onPress={() => setRequestchangepassword(false)}
            >
              <Text style={styles.primaryButtonText}>BACK</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
    )}
  </View>
  ); 
} 

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logo: {
    width: 200,
    height: 200,
    marginBottom:20,
    resizeMode: 'contain',
  },
  formContainer: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 40,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 20,
    textAlign: 'center',
  },
  subtitle: {
     fontSize: 40,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: '#EFEFEF',
    borderRadius: 5,
    paddingHorizontal: 12,
    marginBottom: 15,
    fontSize: 18,
  },
  forgot: {
    color: '#fff',
    textDecorationLine: 'underline',
    marginBottom: 25,
    fontSize: 16,
    fontWeight: '500',
  },
  primaryButton: {
    width: '100%',
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  primaryButtonText: {
    color: 'red',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
