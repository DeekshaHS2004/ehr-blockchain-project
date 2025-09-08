import React, { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Divider,
  Link,
  Alert,
  InputAdornment,
  IconButton,
  CircularProgress,
  Card,
  CardContent,
  Grid,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Phone,
  AccountBalanceWallet,
  LocalHospital,
  Person,
  Security,
} from '@mui/icons-material';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { motion } from 'framer-motion';

import { useAuth } from '../contexts/AuthContext';
import { useWeb3 } from '../contexts/Web3Context';

const Login = () => {
  const navigate = useNavigate();
  const { login, loading, error, clearError } = useAuth();
  const { connectWallet, account, isConnected } = useWeb3();
  
  const [loginMethod, setLoginMethod] = useState('phone'); // 'phone' or 'wallet'
  const [showPassword, setShowPassword] = useState(false);
  
  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    defaultValues: {
      phoneNumber: '',
      walletAddress: '',
    },
  });

  // Watch wallet address changes
  const walletAddress = watch('walletAddress');

  // Auto-fill wallet address when connected
  useEffect(() => {
    if (isConnected && account && loginMethod === 'wallet') {
      setValue('walletAddress', account);
    }
  }, [isConnected, account, loginMethod, setValue]);

  // Clear errors when switching methods
  useEffect(() => {
    clearError();
  }, [loginMethod, clearError]);

  const handleLogin = async (data) => {
    const credentials = loginMethod === 'phone' 
      ? { phoneNumber: data.phoneNumber }
      : { walletAddress: data.walletAddress };
      
    const result = await login(credentials);
    
    if (result.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  const handleWalletConnect = async () => {
    try {
      await connectWallet();
    } catch (error) {
      console.error('Wallet connection failed:', error);
    }
  };

  const features = [
    {
      icon: <Security color="primary" />,
      title: 'Blockchain Security',
      description: 'Your medical records are secured with blockchain technology'
    },
    {
      icon: <Person color="primary" />,
      title: 'Patient Control',
      description: 'You have full control over who can access your health data'
    },
    {
      icon: <LocalHospital color="primary" />,
      title: 'Hospital Network',
      description: 'Seamless sharing between verified healthcare providers'
    },
  ];

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      alignItems: 'center',
      py: 4
    }}>
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="center">
          {/* Left side - Features */}
          <Grid item xs={12} md={6}>
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Typography 
                variant="h2" 
                component="h1" 
                sx={{ 
                  color: 'white', 
                  mb: 2, 
                  fontWeight: 'bold',
                  textAlign: { xs: 'center', md: 'left' }
                }}
              >
                EHR Blockchain
              </Typography>
              <Typography 
                variant="h6" 
                sx={{ 
                  color: 'white', 
                  mb: 4, 
                  opacity: 0.9,
                  textAlign: { xs: 'center', md: 'left' }
                }}
              >
                Secure, Decentralized Healthcare Records
              </Typography>
              
              <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.2 + index * 0.1 }}
                  >
                    <Card sx={{ mb: 2, backgroundColor: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)' }}>
                      <CardContent sx={{ display: 'flex', alignItems: 'center' }}>
                        <Box sx={{ mr: 2 }}>
                          {feature.icon}
                        </Box>
                        <Box>
                          <Typography variant="h6" sx={{ color: 'white', mb: 0.5 }}>
                            {feature.title}
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'white', opacity: 0.8 }}>
                            {feature.description}
                          </Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </Box>
            </motion.div>
          </Grid>

          {/* Right side - Login Form */}
          <Grid item xs={12} md={6}>
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Paper 
                elevation={10}
                sx={{
                  p: 4,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <Typography variant="h4" component="h2" align="center" sx={{ mb: 3, fontWeight: 600 }}>
                  Welcome Back
                </Typography>
                
                <Typography variant="body1" align="center" sx={{ mb: 4, color: 'text.secondary' }}>
                  Sign in to access your health records securely
                </Typography>

                {error && (
                  <Alert severity="error" sx={{ mb: 3 }} onClose={clearError}>
                    {error}
                  </Alert>
                )}

                {/* Login Method Selection */}
                <Box sx={{ mb: 3 }}>
                  <Grid container spacing={1}>
                    <Grid item xs={6}>
                      <Button
                        fullWidth
                        variant={loginMethod === 'phone' ? 'contained' : 'outlined'}
                        onClick={() => setLoginMethod('phone')}
                        startIcon={<Phone />}
                        sx={{ py: 1.5 }}
                      >
                        Phone Login
                      </Button>
                    </Grid>
                    <Grid item xs={6}>
                      <Button
                        fullWidth
                        variant={loginMethod === 'wallet' ? 'contained' : 'outlined'}
                        onClick={() => setLoginMethod('wallet')}
                        startIcon={<AccountBalanceWallet />}
                        sx={{ py: 1.5 }}
                      >
                        Wallet Login
                      </Button>
                    </Grid>
                  </Grid>
                </Box>

                <form onSubmit={handleSubmit(handleLogin)}>
                  {loginMethod === 'phone' ? (
                    <Controller
                      name="phoneNumber"
                      control={control}
                      rules={{
                        required: 'Phone number is required',
                        pattern: {
                          value: /^[+]?[1-9][\d]{9,14}$/,
                          message: 'Invalid phone number format'
                        }
                      }}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          fullWidth
                          label="Phone Number"
                          placeholder="+91 9876543210"
                          error={!!errors.phoneNumber}
                          helperText={errors.phoneNumber?.message}
                          InputProps={{
                            startAdornment: (
                              <InputAdornment position="start">
                                <Phone color="action" />
                              </InputAdornment>
                            ),
                          }}
                          sx={{ mb: 3 }}
                        />
                      )}
                    />
                  ) : (
                    <Box>
                      <Controller
                        name="walletAddress"
                        control={control}
                        rules={{
                          required: 'Wallet address is required',
                          pattern: {
                            value: /^0x[a-fA-F0-9]{40}$/,
                            message: 'Invalid Ethereum wallet address'
                          }
                        }}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            fullWidth
                            label="Wallet Address"
                            placeholder="0x..."
                            error={!!errors.walletAddress}
                            helperText={errors.walletAddress?.message}
                            InputProps={{
                              startAdornment: (
                                <InputAdornment position="start">
                                  <AccountBalanceWallet color="action" />
                                </InputAdornment>
                              ),
                            }}
                            sx={{ mb: 2 }}
                          />
                        )}
                      />
                      
                      <Button
                        fullWidth
                        variant="outlined"
                        onClick={handleWalletConnect}
                        disabled={loading}
                        sx={{ mb: 3 }}
                      >
                        {isConnected ? `Connected: ${account?.slice(0, 6)}...${account?.slice(-4)}` : 'Connect Wallet'}
                      </Button>
                    </Box>
                  )}

                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={loading}
                    sx={{ 
                      py: 1.5, 
                      mb: 3,
                      background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
                    }}
                  >
                    {loading ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      'Sign In'
                    )}
                  </Button>
                </form>

                <Divider sx={{ my: 3 }}>
                  <Typography variant="body2" color="text.secondary">
                    OR
                  </Typography>
                </Divider>

                <Box textAlign="center">
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Don't have an account?
                  </Typography>
                  <Link
                    component={RouterLink}
                    to="/register"
                    sx={{ 
                      textDecoration: 'none',
                      fontWeight: 600,
                      '&:hover': { textDecoration: 'underline' }
                    }}
                  >
                    Create Account
                  </Link>
                </Box>

                <Box sx={{ mt: 4, p: 2, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary" align="center" display="block">
                    🔒 Your data is protected by blockchain technology and end-to-end encryption
                  </Typography>
                </Box>
              </Paper>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default Login;