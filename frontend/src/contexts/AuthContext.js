import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

// Initial state
const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  loading: false,
  isAuthenticated: false,
  error: null,
};

// Action types
const AUTH_ACTIONS = {
  SET_LOADING: 'SET_LOADING',
  LOGIN_SUCCESS: 'LOGIN_SUCCESS',
  LOGOUT: 'LOGOUT',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  UPDATE_USER: 'UPDATE_USER',
  REFRESH_TOKEN: 'REFRESH_TOKEN',
};

// Auth reducer
function authReducer(state, action) {
  switch (action.type) {
    case AUTH_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: action.payload,
        error: null,
      };

    case AUTH_ACTIONS.LOGIN_SUCCESS:
      const { user, token } = action.payload;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      
      return {
        ...state,
        user,
        token,
        isAuthenticated: true,
        loading: false,
        error: null,
      };

    case AUTH_ACTIONS.LOGOUT:
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
        error: null,
      };

    case AUTH_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        loading: false,
      };

    case AUTH_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    case AUTH_ACTIONS.UPDATE_USER:
      const updatedUser = { ...state.user, ...action.payload };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      return {
        ...state,
        user: updatedUser,
      };

    case AUTH_ACTIONS.REFRESH_TOKEN:
      localStorage.setItem('token', action.payload);
      
      return {
        ...state,
        token: action.payload,
      };

    default:
      return state;
  }
}

// Create context
const AuthContext = createContext();

// Auth provider component
export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Set loading
  const setLoading = useCallback((loading) => {
    dispatch({ type: AUTH_ACTIONS.SET_LOADING, payload: loading });
  }, []);

  // Set error
  const setError = useCallback((error) => {
    dispatch({ type: AUTH_ACTIONS.SET_ERROR, payload: error });
  }, []);

  // Clear error
  const clearError = useCallback(() => {
    dispatch({ type: AUTH_ACTIONS.CLEAR_ERROR });
  }, []);

  // Check authentication status
  const checkAuth = useCallback(async () => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) {
      return;
    }

    setLoading(true);
    
    try {
      const response = await authAPI.validateToken();
      
      if (response.data.success) {
        const user = JSON.parse(userData);
        dispatch({ 
          type: AUTH_ACTIONS.LOGIN_SUCCESS, 
          payload: { user, token } 
        });
      } else {
        throw new Error('Token validation failed');
      }
    } catch (error) {
      console.error('Token validation error:', error);
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.error('Session expired. Please login again.');
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  // Send OTP
  const sendOTP = useCallback(async (phoneNumber) => {
    setLoading(true);
    clearError();
    
    try {
      const response = await authAPI.sendOTP({ phoneNumber });
      
      if (response.data.success) {
        toast.success('OTP sent successfully');
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Failed to send OTP');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to send OTP';
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading, clearError, setError]);

  // Verify OTP
  const verifyOTP = useCallback(async (phoneNumber, otp) => {
    setLoading(true);
    clearError();
    
    try {
      const response = await authAPI.verifyOTP({ phoneNumber, otp });
      
      if (response.data.success) {
        toast.success('Phone number verified successfully');
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Invalid OTP');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Invalid OTP';
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading, clearError, setError]);

  // Register user
  const register = useCallback(async (userData) => {
    setLoading(true);
    clearError();
    
    try {
      const response = await authAPI.register(userData);
      
      if (response.data.success) {
        const { user, token } = response.data.data;
        dispatch({ 
          type: AUTH_ACTIONS.LOGIN_SUCCESS, 
          payload: { user, token } 
        });
        
        toast.success('Registration successful!');
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Registration failed');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Registration failed';
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading, clearError, setError]);

  // Login user
  const login = useCallback(async (credentials) => {
    setLoading(true);
    clearError();
    
    try {
      const response = await authAPI.login(credentials);
      
      if (response.data.success) {
        const { user, token } = response.data.data;
        dispatch({ 
          type: AUTH_ACTIONS.LOGIN_SUCCESS, 
          payload: { user, token } 
        });
        
        toast.success(`Welcome back, ${user.name}!`);
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Login failed');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      setError(errorMessage);
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading, clearError, setError]);

  // Logout user
  const logout = useCallback(async () => {
    setLoading(true);
    
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.success('Logged out successfully');
      setLoading(false);
    }
  }, [setLoading]);

  // Refresh token
  const refreshToken = useCallback(async () => {
    try {
      const response = await authAPI.refreshToken();
      
      if (response.data.success) {
        const { token } = response.data.data;
        dispatch({ 
          type: AUTH_ACTIONS.REFRESH_TOKEN, 
          payload: token 
        });
        return token;
      } else {
        throw new Error('Token refresh failed');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      dispatch({ type: AUTH_ACTIONS.LOGOUT });
      toast.error('Session expired. Please login again.');
      throw error;
    }
  }, []);

  // Update user profile
  const updateUser = useCallback((updates) => {
    dispatch({ 
      type: AUTH_ACTIONS.UPDATE_USER, 
      payload: updates 
    });
  }, []);

  // Get user profile
  const getProfile = useCallback(async () => {
    setLoading(true);
    
    try {
      const response = await authAPI.getProfile();
      
      if (response.data.success) {
        const user = response.data.data.user;
        updateUser(user);
        return { success: true, data: user };
      } else {
        throw new Error(response.data.message || 'Failed to get profile');
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to get profile';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError, updateUser]);

  // Auto-refresh token before expiry
  useEffect(() => {
    if (!state.token || !state.isAuthenticated) return;

    const tokenRefreshInterval = setInterval(async () => {
      try {
        await refreshToken();
      } catch (error) {
        console.error('Auto token refresh failed:', error);
      }
    }, 30 * 60 * 1000); // Refresh every 30 minutes

    return () => clearInterval(tokenRefreshInterval);
  }, [state.token, state.isAuthenticated, refreshToken]);

  // Initialize auth on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Context value
  const value = {
    // State
    user: state.user,
    token: state.token,
    loading: state.loading,
    isAuthenticated: state.isAuthenticated,
    error: state.error,
    
    // Actions
    sendOTP,
    verifyOTP,
    register,
    login,
    logout,
    checkAuth,
    refreshToken,
    updateUser,
    getProfile,
    setError,
    clearError,
    
    // Utility functions
    isPatient: () => state.user?.userType === 'patient',
    isHospital: () => state.user?.userType === 'hospital',
    isAdmin: () => state.user?.userType === 'admin',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use auth context
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

// Higher-order component for protecting routes
export function withAuth(Component) {
  return function AuthenticatedComponent(props) {
    const { isAuthenticated, loading } = useAuth();
    
    if (loading) {
      return <div>Loading...</div>;
    }
    
    if (!isAuthenticated) {
      return <Navigate to="/login" replace />;
    }
    
    return <Component {...props} />;
  };
}

// Hook for role-based access control
export function usePermissions() {
  const { user } = useAuth();
  
  const can = useCallback((permission, resource) => {
    if (!user) return false;
    
    // Admin has all permissions
    if (user.userType === 'admin') return true;
    
    // Define permission matrix
    const permissions = {
      patient: {
        'read': ['own_records', 'own_profile'],
        'write': ['own_profile'],
        'create': ['access_permissions'],
        'delete': ['access_permissions'],
      },
      hospital: {
        'read': ['patient_records', 'own_profile'],
        'write': ['patient_records', 'own_profile'],
        'create': ['records'],
        'delete': [],
      },
    };
    
    const userPermissions = permissions[user.userType] || {};
    const allowedResources = userPermissions[permission] || [];
    
    return allowedResources.includes(resource);
  }, [user]);
  
  const canAccess = useCallback((userTypes) => {
    if (!user) return false;
    return userTypes.includes(user.userType);
  }, [user]);
  
  return { can, canAccess };
}

export default AuthContext;