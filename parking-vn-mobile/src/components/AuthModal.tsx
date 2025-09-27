import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../services/AuthContext';

interface AuthModalProps {
  visible: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ visible, onClose }) => {
  const { login, register, verifyOTP } = useAuth();

  // State
  const [step, setStep] = useState<'phone' | 'otp' | 'register'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [role, setRole] = useState<'user' | 'provider'>('user');
  const [isLoading, setIsLoading] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);

  const resetForm = () => {
    setStep('phone');
    setPhoneNumber('');
    setOtp('');
    setRole('user');
    setIsLoading(false);
    setIsNewUser(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const formatPhoneNumber = (text: string): string => {
    // Remove all non-digits
    let cleaned = text.replace(/\D/g, '');
    
    // Add +84 prefix if not present
    if (cleaned.startsWith('0')) {
      cleaned = '84' + cleaned.slice(1);
    } else if (!cleaned.startsWith('84')) {
      cleaned = '84' + cleaned;
    }
    
    return '+' + cleaned;
  };

  const validatePhoneNumber = (phone: string): boolean => {
    // Vietnamese phone number validation
    const phoneRegex = /^\+84[3-9]\d{7,8}$/;
    return phoneRegex.test(phone);
  };

  const handlePhoneSubmit = async () => {
    const formattedPhone = formatPhoneNumber(phoneNumber);
    
    if (!validatePhoneNumber(formattedPhone)) {
      Alert.alert('Invalid Phone', 'Please enter a valid Vietnamese phone number');
      return;
    }

    try {
      setIsLoading(true);
      
      // Try login first
      const loginResult = await login(formattedPhone);
      
      if (loginResult.success) {
        setPhoneNumber(formattedPhone);
        setStep('otp');
        setIsNewUser(false);
      } else {
        // If login fails, check if it's because user doesn't exist
        if (loginResult.message.includes('not found') || loginResult.message.includes('does not exist')) {
          setIsNewUser(true);
          setStep('register');
        } else {
          Alert.alert('Login Error', loginResult.message);
        }
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async () => {
    const formattedPhone = formatPhoneNumber(phoneNumber);
    
    try {
      setIsLoading(true);
      
      const result = await register(formattedPhone, role);
      
      if (result.success) {
        setPhoneNumber(formattedPhone);
        setStep('otp');
        Alert.alert('Success', 'OTP sent to your phone number');
      } else {
        Alert.alert('Registration Error', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPSubmit = async () => {
    if (otp.length !== 6) {
      Alert.alert('Invalid OTP', 'Please enter the 6-digit OTP code');
      return;
    }

    try {
      setIsLoading(true);
      
      const result = await verifyOTP(phoneNumber, otp);
      
      if (result.success) {
        Alert.alert('Success', 'Welcome to ParkingVN!');
        handleClose();
      } else {
        Alert.alert('Invalid OTP', result.message);
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderPhoneStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Welcome to ParkingVN</Text>
      <Text style={styles.subtitle}>Enter your phone number to get started</Text>
      
      <View style={styles.inputContainer}>
        <Ionicons name="call" size={20} color="#666" style={styles.inputIcon} />
        <TextInput
          style={styles.textInput}
          placeholder="Phone number (e.g., 0901234567)"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          maxLength={15}
          autoFocus
        />
      </View>
      
      <TouchableOpacity
        style={[styles.primaryButton, (!phoneNumber || isLoading) && styles.disabledButton]}
        onPress={handlePhoneSubmit}
        disabled={!phoneNumber || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.primaryButtonText}>Continue</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderRegisterStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Create Account</Text>
      <Text style={styles.subtitle}>Choose your account type</Text>
      
      <View style={styles.roleContainer}>
        <TouchableOpacity
          style={[styles.roleButton, role === 'user' && styles.roleButtonActive]}
          onPress={() => setRole('user')}
        >
          <Ionicons 
            name="car" 
            size={24} 
            color={role === 'user' ? 'white' : '#666'} 
          />
          <Text style={[
            styles.roleButtonText,
            role === 'user' && styles.roleButtonTextActive
          ]}>
            Driver
          </Text>
          <Text style={[
            styles.roleButtonSubtext,
            role === 'user' && styles.roleButtonSubtextActive
          ]}>
            Find & reserve parking
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.roleButton, role === 'provider' && styles.roleButtonActive]}
          onPress={() => setRole('provider')}
        >
          <Ionicons 
            name="business" 
            size={24} 
            color={role === 'provider' ? 'white' : '#666'} 
          />
          <Text style={[
            styles.roleButtonText,
            role === 'provider' && styles.roleButtonTextActive
          ]}>
            Provider
          </Text>
          <Text style={[
            styles.roleButtonSubtext,
            role === 'provider' && styles.roleButtonSubtextActive
          ]}>
            Manage parking lots
          </Text>
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity
        style={[styles.primaryButton, isLoading && styles.disabledButton]}
        onPress={handleRegister}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.primaryButtonText}>Create Account</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => setStep('phone')}
      >
        <Text style={styles.secondaryButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderOTPStep = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.title}>Verify Phone Number</Text>
      <Text style={styles.subtitle}>
        Enter the 6-digit code sent to {phoneNumber}
      </Text>
      
      <View style={styles.inputContainer}>
        <Ionicons name="key" size={20} color="#666" style={styles.inputIcon} />
        <TextInput
          style={styles.textInput}
          placeholder="6-digit OTP code"
          value={otp}
          onChangeText={setOtp}
          keyboardType="number-pad"
          maxLength={6}
          autoFocus
        />
      </View>
      
      <TouchableOpacity
        style={[styles.primaryButton, (otp.length !== 6 || isLoading) && styles.disabledButton]}
        onPress={handleOTPSubmit}
        disabled={otp.length !== 6 || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.primaryButtonText}>Verify</Text>
        )}
      </TouchableOpacity>
      
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => setStep(isNewUser ? 'register' : 'phone')}
      >
        <Text style={styles.secondaryButtonText}>Back</Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={styles.linkButton}
        onPress={handlePhoneSubmit}
        disabled={isLoading}
      >
        <Text style={styles.linkButtonText}>Resend OTP</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.content}>
          {step === 'phone' && renderPhoneStep()}
          {step === 'register' && renderRegisterStep()}
          {step === 'otp' && renderOTPStep()}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
    paddingTop: 60,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 24,
    height: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  roleContainer: {
    marginBottom: 32,
  },
  roleButton: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  roleButtonActive: {
    borderColor: '#2E8B57',
    backgroundColor: '#2E8B57',
  },
  roleButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  roleButtonTextActive: {
    color: 'white',
  },
  roleButtonSubtext: {
    fontSize: 14,
    color: '#666',
  },
  roleButtonSubtextActive: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  primaryButton: {
    backgroundColor: '#2E8B57',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#2E8B57',
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  secondaryButtonText: {
    color: '#2E8B57',
    fontSize: 18,
    fontWeight: '600',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  linkButtonText: {
    color: '#2E8B57',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default AuthModal;