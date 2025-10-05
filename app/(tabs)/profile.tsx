import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  Platform,
  ActivityIndicator,
  Switch,
  Animated,
  Dimensions,
  Modal,
  I18nManager,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Camera,
  Edit3,
  Award,
  ChevronRight,
  Settings,
  HelpCircle,
  FileText,
  LogOut,
  Bell,
  Lock,
  Heart,
  AlertTriangle,
  Users,
  MapPin,
  Shield,
  Phone,
  User,
  Calendar,
  Check,
  X
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/lib/supabase';

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#FAFBFD',
  },
  containerDark: {
    backgroundColor: '#000000',
  },
  compactHeader: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  compactAvatarContainer: {
    position: 'relative',
  },
  compactAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  compactAvatarPlaceholder: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#6C63FF',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 2,
  },
  headerEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  tabContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#ffffff',
  },
  tabContainerDark: {
    backgroundColor: '#1C1C1E',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f5',
    borderRadius: 16,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  tabIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  tabIconActive: {
    backgroundColor: '#6C63FF',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#8e8e93',
  },
  tabLabelActive: {
    color: '#6C63FF',
  },
  tabLabelDark: {
    color: '#666',
  },
  tabIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    width: width / 3 - 8,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  tabContent: {
    flex: 1,
  },
  tabContentContainer: {
    padding: 24,
  },
  tabSection: {
    gap: 24,
  },
  statsDashboard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  statsDashboardDark: {
    backgroundColor: '#1C1C1E',
  },
  dashboardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 20,
    textAlign: 'center',
  },
  dashboardTitleDark: {
    color: '#ffffff',
  },
  statsGrid: {
    gap: 16,
  },
  mainStatCard: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  mainStatCardDark: {
    shadowOpacity: 0.2,
  },
  mainStatGradient: {
    padding: 20,
  },
  mainStatContent: {
    alignItems: 'center',
  },
  mainStatNumber: {
    fontSize: 48,
    fontWeight: '300',
    color: '#ffffff',
    marginBottom: 4,
  },
  mainStatLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  progressBar: {
    width: 100,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    marginTop: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 2,
  },
  secondaryStats: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryStatCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  secondaryStatCardDark: {
    backgroundColor: '#2C2C2E',
  },
  secondaryStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  secondaryStatNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  secondaryStatNumberDark: {
    color: '#ffffff',
  },
  secondaryStatLabel: {
    fontSize: 11,
    color: '#8e8e93',
    textAlign: 'center',
  },
  secondaryStatLabelDark: {
    color: '#666',
  },
  achievementsSection: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  achievementsSectionDark: {
    backgroundColor: '#1C1C1E',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  sectionTitleDark: {
    color: '#ffffff',
  },
  viewAllLink: {
    fontSize: 14,
    color: '#6C63FF',
    fontWeight: '600',
  },
  achievementsScroll: {
    marginHorizontal: -8,
    paddingHorizontal: 8,
  },
  achievementCard: {
    width: 140,
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 8,
    alignItems: 'center',
  },
  achievementCardUnlocked: {
    backgroundColor: '#f0f8ff',
    borderWidth: 2,
    borderColor: '#6C63FF',
  },
  achievementCardDark: {
    backgroundColor: '#2C2C2E',
  },
  achievementIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  achievementTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    textAlign: 'center',
    marginBottom: 4,
  },
  achievementTitleUnlocked: {
    color: '#6C63FF',
  },
  achievementTitleDark: {
    color: '#ffffff',
  },
  achievementDesc: {
    fontSize: 12,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 16,
  },
  achievementDescDark: {
    color: '#666',
  },
  recentActivitySection: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  recentActivitySectionDark: {
    backgroundColor: '#1C1C1E',
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 8,
  },
  activityCardDark: {
    backgroundColor: '#2C2C2E',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityIconDark: {
    backgroundColor: 'rgba(108, 99, 255, 0.2)',
  },
  activityInfo: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1C1E',
    marginBottom: 2,
  },
  activityTitleDark: {
    color: '#ffffff',
  },
  activityTime: {
    fontSize: 12,
    color: '#8e8e93',
  },
  activityTimeDark: {
    color: '#666',
  },
  emptyActivity: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  emptyActivityText: {
    fontSize: 16,
    color: '#8e8e93',
    marginTop: 12,
    textAlign: 'center',
  },
  emptyActivityTextDark: {
    color: '#666',
  },
  emptyActivitySubtext: {
    fontSize: 14,
    color: '#8e8e93',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyActivitySubtextDark: {
    color: '#666',
  },
  profileSummary: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  profileSummaryDark: {
    backgroundColor: '#1C1C1E',
  },
  profileSummaryContent: {
    marginBottom: 16,
  },
  profileSummaryName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1C1C1E',
    marginBottom: 4,
  },
  profileSummaryNameDark: {
    color: '#ffffff',
  },
  profileSummaryEmail: {
    fontSize: 16,
    color: '#8e8e93',
    marginBottom: 8,
  },
  profileSummaryEmailDark: {
    color: '#666',
  },
  profileSummaryBio: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  profileSummaryBioDark: {
    color: '#b0b0b0',
  },
  editProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6C63FF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  editProfileButtonDark: {
    backgroundColor: '#6C63FF',
  },
  editProfileText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  profileCards: {
    gap: 16,
  },
  profileCard: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  profileCardDark: {
    backgroundColor: '#1C1C1E',
  },
  profileCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  profileCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  profileCardTitleDark: {
    color: '#ffffff',
  },
  profileCardContent: {
    gap: 12,
  },
  profileField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  profileFieldLabel: {
    fontSize: 14,
    color: '#8e8e93',
    fontWeight: '500',
  },
  profileFieldLabelDark: {
    color: '#666',
  },
  profileFieldValue: {
    fontSize: 14,
    color: '#1C1C1E',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  profileFieldValueDark: {
    color: '#ffffff',
  },
  settingsSection: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  settingsSectionDark: {
    backgroundColor: '#1C1C1E',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  settingLabelDark: {
    color: '#ffffff',
  },
  menuSection: {
    backgroundColor: '#ffffff',
    marginTop: 16,
    marginHorizontal: 24,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  menuSectionDark: {
    backgroundColor: '#1C1C1E',
    shadowOpacity: 0.12,
  },
  menuSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8e8e93',
    textTransform: 'uppercase',
    marginTop: 8,
    marginBottom: 8,
    letterSpacing: 1,
  },
  menuSectionTitleDark: {
    color: '#666',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.04)',
  },
  menuItemDark: {
    borderBottomColor: 'rgba(255, 255, 255, 0.04)',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(108, 99, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuIconContainerDark: {
    backgroundColor: 'rgba(108, 99, 255, 0.15)',
  },
  menuItemText: {
    fontSize: 16,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  menuItemTextDark: {
    color: '#FFFFFF',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    marginTop: 24,
    marginBottom: 40,
    marginHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 16,
    gap: 10,
  },
  signOutButtonDark: {
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF3B30',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editModalContent: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    width: '90%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  editModalContentDark: {
    backgroundColor: '#1C1C1E',
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  editModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1C1C1E',
  },
  editModalTitleDark: {
    color: '#ffffff',
  },
  editModalScroll: {
    maxHeight: 400,
  },
  editForm: {
    padding: 24,
    gap: 20,
  },
  editSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6C63FF',
  },
  editSectionTitleDark: {
    color: '#6C63FF',
  },
  editFieldGroup: {
    flexDirection: 'row',
    gap: 12,
  },
  editField: {
    flex: 1,
  },
  editFieldLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    marginBottom: 8,
  },
  editFieldLabelDark: {
    color: '#b0b0b0',
  },
  editFieldInput: {
    borderWidth: 1,
    borderColor: '#E5E5EA',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1C1C1E',
    backgroundColor: '#FAFAFA',
  },
  editFieldInputDark: {
    borderColor: '#3C3C3E',
    color: '#ffffff',
    backgroundColor: '#2C2C2E',
  },
  editFieldTextArea: {
    minHeight: 80,
    textAlignVertical: 'top',
    paddingTop: 12,
  },
  characterCount: {
    fontSize: 12,
    color: '#8e8e93',
    textAlign: 'right',
    marginTop: 4,
  },
  characterCountDark: {
    color: '#666',
  },
  editModalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  editCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    alignItems: 'center',
  },
  editCancelButtonDark: {
    borderColor: '#3C3C3E',
  },
  editCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  editCancelTextDark: {
    color: '#b0b0b0',
  },
  editSaveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#6C63FF',
    alignItems: 'center',
  },
  editSaveButtonDark: {
    backgroundColor: '#6C63FF',
  },
  editSaveText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});



interface ProfileData {
  firstName: string;
  lastName: string;
  displayName: string;
  phone: string;
  bio: string;
  location: string;
  birthDate: string;
  emergencyContact: string;
  emergencyContactName: string;
  bloodType: string;
  allergies: string;
  medications: string;
  profileImage: string | null;
  notificationsEnabled: boolean;
  locationSharingEnabled: boolean;
  darkModeEnabled: boolean;
  gender: string;
  occupation: string;
  company: string;
  website: string;
  socialMedia: {
    twitter: string;
    instagram: string;
    linkedin: string;
  };
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export default function ProfileScreen() {
  const { user, updateProfile, signOut } = useAuth();
  const { t, isDark } = useSettings();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'profile' | 'settings'>('overview');
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const tabIndicatorAnim = useRef(new Animated.Value(0)).current;
  
  // Profile data state
  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: '',
    lastName: '',
    displayName: '',
    phone: '',
    bio: '',
    location: '',
    birthDate: '',
    emergencyContact: '',
    emergencyContactName: '',
    bloodType: '',
    allergies: '',
    medications: '',
    profileImage: null,
    notificationsEnabled: true,
    locationSharingEnabled: true,
    darkModeEnabled: false,
    gender: '',
    occupation: '',
    company: '',
    website: '',
    socialMedia: {
      twitter: '',
      instagram: '',
      linkedin: '',
    },
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });
  
  // Stats from real data
  const [stats, setStats] = useState({
    vibesReported: 0,
    eventsReported: 0,
    sosReported: 0,
    communityScore: 0,
    totalReports: 0,
    resolvedReports: 0,
  });

  const [achievements, setAchievements] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Memoized computed values to prevent unnecessary re-renders
  const memoizedAchievements = useMemo(() => {
    return [
      { id: 'first_vibe', title: 'First Vibe', description: 'Shared your first vibe', icon: Heart, unlocked: stats.vibesReported > 0, color: '#4CAF50' },
      { id: 'vibe_master', title: 'Vibe Master', description: 'Reported 10 vibes', icon: Heart, unlocked: stats.vibesReported >= 10, color: '#FF9800' },
      { id: 'community_helper', title: 'Helper', description: 'Used SOS feature', icon: Shield, unlocked: stats.sosReported > 0, color: '#F44336' },
      { id: 'active_member', title: 'Active Member', description: '20+ total reports', icon: Award, unlocked: stats.totalReports >= 20, color: '#9C27B0' },
    ];
  }, [stats.vibesReported, stats.sosReported, stats.totalReports]);

  // Function to refresh cache when data changes
  const refreshData = useCallback(async () => {
    if (!user) return;

    try {
      // Clear cache
      const cacheKey = `profile_cache_${user.id}`;
      await AsyncStorage.removeItem(cacheKey);
      await AsyncStorage.removeItem(`${cacheKey}_timestamp`);

      // Reload data
      await loadAllData();
    } catch (error) {
      console.error('Error refreshing data:', error);
    }
  }, [user]);

  // Define data loading functions first
  const loadProfileData = useCallback(async () => {
    if (!user) throw new Error('No user');

    // Try to load from Supabase users table first
    const { data: userData, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single() as any;

    if (!error && userData) {
      return {
        firstName: userData.first_name || '',
        lastName: userData.last_name || '',
        displayName: userData.display_name || `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || user.email?.split('@')[0] || 'User',
        phone: userData.phone || '',
        bio: userData.bio || '',
        location: userData.location || '',
        birthDate: userData.birth_date || '',
        emergencyContact: userData.emergency_contact || '',
        emergencyContactName: userData.emergency_contact_name || '',
        bloodType: userData.blood_type || '',
        allergies: userData.allergies || '',
        medications: userData.medications || '',
        profileImage: userData.profile_image_url || null,
        notificationsEnabled: userData.notifications_enabled ?? true,
        locationSharingEnabled: userData.location_sharing_enabled ?? true,
        darkModeEnabled: userData.dark_mode_enabled ?? false,
        gender: userData.gender || '',
        occupation: userData.occupation || '',
        company: userData.company || '',
        website: userData.website || '',
        socialMedia: userData.social_media || {
          twitter: '',
          instagram: '',
          linkedin: '',
        },
        address: userData.address || '',
        city: userData.city || '',
        state: userData.state || '',
        zipCode: userData.zip_code || '',
        country: userData.country || '',
      };
    }

    // Fallback to AsyncStorage and user metadata
    const savedProfile = await AsyncStorage.getItem(`profile_${user.id}`);
    let profileData: any = {};

    if (savedProfile) {
      profileData = JSON.parse(savedProfile);
    }

    if (user.user_metadata) {
      profileData = {
        ...profileData,
        displayName: user.user_metadata.displayName || user.email?.split('@')[0] || 'User',
        phone: user.user_metadata.phone || '',
        bio: user.user_metadata.bio || '',
        location: user.user_metadata.location || '',
        birthDate: user.user_metadata.birthDate || '',
        emergencyContact: user.user_metadata.emergencyContact || '',
        emergencyContactName: user.user_metadata.emergencyContactName || '',
        bloodType: user.user_metadata.bloodType || '',
        allergies: user.user_metadata.allergies || '',
        medications: user.user_metadata.medications || '',
        profileImage: user.user_metadata.profile_image_url || null,
      };
    }

    return profileData;
  }, [user]);

  const loadStatsData = useCallback(async (): Promise<{ stats: any, achievements: any[], recentActivity: any[] }> => {
    if (!user) throw new Error('No user');

    // Load alerts from Supabase
    const { data: alerts, error: alertsError } = await supabase
      .from('alerts')
      .select('*')
      .eq('user_id', user.id) as { data: any[] | null, error: any };

    if (alertsError) {
      throw alertsError;
    }

    const alertsData = alerts || [];

    // Calculate stats efficiently
    let vibes = 0, events = 0, sos = 0, resolved = 0;

    for (const alert of alertsData) {
      switch (alert.report_type) {
        case 'vibe': vibes++; break;
        case 'event': events++; break;
        case 'sos': sos++; break;
      }
      if (alert.resolved || alert.responded_by) {
        resolved++;
      }
    }

    const totalReports = alertsData.length;
    const stats = {
      vibesReported: vibes,
      eventsReported: events,
      sosReported: sos,
      communityScore: Math.min(100, totalReports * 10),
      totalReports: totalReports,
      resolvedReports: resolved,
    };

    // Sort and get recent activity (more efficient than sorting entire array)
    const recentActivity = alertsData
      .map(alert => ({
        ...alert,
        sortKey: new Date(alert.created_at || alert.timestamp || 0).getTime()
      }))
      .sort((a, b) => b.sortKey - a.sortKey)
      .slice(0, 5);

    // Generate achievements based on stats
    const achievements = [];
    if (vibes >= 1) achievements.push({ id: 'first_vibe', title: 'First Vibe', description: 'Shared your first vibe' });
    if (vibes >= 5) achievements.push({ id: 'vibe5', title: 'Vibe Reporter', description: 'Reported 5 vibes' });
    if (vibes >= 10) achievements.push({ id: 'vibe10', title: 'Vibe Master', description: 'Reported 10 vibes' });
    if (events >= 1) achievements.push({ id: 'first_event', title: 'Event Spotter', description: 'Reported your first event' });
    if (events >= 5) achievements.push({ id: 'event5', title: 'Event Watcher', description: 'Reported 5 events' });
    if (sos >= 1) achievements.push({ id: 'helper', title: 'Community Helper', description: 'Used SOS feature' });
    if (totalReports >= 20) achievements.push({ id: 'active', title: 'Active Member', description: '20+ total reports' });

    return { stats, achievements, recentActivity };
  }, [user]);

  // Load profile data on mount with caching
  useEffect(() => {
    loadAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadAllData = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    setStatsLoading(true);

    try {
      // Check cache first
      const cacheKey = `profile_cache_${user.id}`;
      const cachedData = await AsyncStorage.getItem(cacheKey);
      const cacheTimestamp = await AsyncStorage.getItem(`${cacheKey}_timestamp`);
      const isCacheValid = cacheTimestamp && (Date.now() - parseInt(cacheTimestamp)) < 5 * 60 * 1000; // 5 minutes

      if (cachedData && isCacheValid) {
        const parsed = JSON.parse(cachedData);
        setProfileData(prev => ({ ...prev, ...parsed.profileData }));
        setStats(parsed.stats);
        setAchievements(parsed.achievements);
        setRecentActivity(parsed.recentActivity);
        setDataLoaded(true);
        setLoading(false);
        setStatsLoading(false);
        return;
      }

      // Load profile data and stats in parallel
      const [profileResult, statsResult] = await Promise.allSettled([
        loadProfileData(),
        loadStatsData()
      ]);

      // Handle profile data
      if (profileResult.status === 'fulfilled') {
        setProfileData(prev => ({ ...prev, ...profileResult.value }));
      }

      // Handle stats data
      if (statsResult.status === 'fulfilled') {
        const { stats: newStats, achievements: newAchievements, recentActivity: newRecentActivity } = statsResult.value;
        setStats(newStats);
        setAchievements(newAchievements);
        setRecentActivity(newRecentActivity);
      }

      // Cache the data
      const dataToCache = {
        profileData: profileResult.status === 'fulfilled' ? profileResult.value : {},
        stats: statsResult.status === 'fulfilled' ? statsResult.value.stats : {
          vibesReported: 0,
          eventsReported: 0,
          sosReported: 0,
          communityScore: 0,
          totalReports: 0,
          resolvedReports: 0,
        },
        achievements: statsResult.status === 'fulfilled' ? statsResult.value.achievements : [],
        recentActivity: statsResult.status === 'fulfilled' ? statsResult.value.recentActivity : [],
      };

      await AsyncStorage.setItem(cacheKey, JSON.stringify(dataToCache));
      await AsyncStorage.setItem(`${cacheKey}_timestamp`, Date.now().toString());

      setDataLoaded(true);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
      setStatsLoading(false);
    }
  }, [user]);

  const handleImagePicker = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(t('permissionRequired'), t('permissionMessage'));
          return;
        }
      }

      Alert.alert(
        t('changePhoto'),
        t('selectOption'),
        [
          { text: t('cancel'), style: 'cancel' },
          { text: t('camera'), onPress: () => openCamera() },
          { text: t('gallery'), onPress: () => openImageLibrary() },
        ]
      );
    } catch (error) {
      console.error('Error requesting permissions:', error);
    }
  };

  const openCamera = async () => {
    try {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert(t('permissionRequired'), t('permissionMessage'));
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        await uploadImage(imageUri);
      }
    } catch (error) {
      console.error('Error opening camera:', error);
      Alert.alert('Error', 'Failed to open camera');
    }
  };

  const openImageLibrary = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        await uploadImage(imageUri);
      }
    } catch (error) {
      console.error('Error opening image library:', error);
      Alert.alert('Error', 'Failed to open image library');
    }
  };

  const uploadImage = async (imageUri: string) => {
    if (!user) return;
    
    try {
      setSaving(true);
      
      // For web, we'll use the data URI directly
      // For mobile, upload to Supabase Storage
      if (Platform.OS === 'web' || imageUri.startsWith('data:')) {
        // Use data URI directly for web
        setProfileData(prev => ({ ...prev, profileImage: imageUri }));
        
        // Save to database
        const { error } = await supabase
          .from('users')
          .upsert({
            id: user.id,
            email: user.email || '',
            profile_image_url: imageUri,
            updated_at: new Date().toISOString(),
          } as any);
        
        if (error) {
          console.error('Database update error:', error);
          throw error;
        }
        
        await updateProfile({ profile_image_url: imageUri });
        Alert.alert(t('success'), t('profileUpdated'));
      } else {
        // For mobile, upload to Supabase Storage
        const response = await fetch(imageUri);
        const blob = await response.blob();
        
        // Generate unique filename
        const fileName = `${user.id}_${Date.now()}.jpg`;
        
        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('profile-images')
          .upload(fileName, blob, {
            contentType: 'image/jpeg',
            upsert: true,
          });
        
        if (uploadError) {
          console.error('Storage upload error:', uploadError);
          // Fallback to base64
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = async () => {
            const base64data = reader.result as string;
            setProfileData(prev => ({ ...prev, profileImage: base64data }));
            
            const { error } = await supabase
              .from('users')
              .upsert({
                id: user.id,
                email: user.email || '',
                profile_image_url: base64data,
                updated_at: new Date().toISOString(),
              } as any);
            
            if (!error) {
              await updateProfile({ profile_image_url: base64data });
              Alert.alert(t('success'), t('profileUpdated'));
            }
          };
          return;
        }
        
        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('profile-images')
          .getPublicUrl(fileName);
        
        setProfileData(prev => ({ ...prev, profileImage: publicUrl }));
        
        // Save URL to database
        const { error } = await supabase
          .from('users')
          .upsert({
            id: user.id,
            email: user.email || '',
            profile_image_url: publicUrl,
            updated_at: new Date().toISOString(),
          } as any);
        
        if (error) {
          console.error('Database update error:', error);
          throw error;
        }
        
        await updateProfile({ profile_image_url: publicUrl });
        Alert.alert(t('success'), t('profileUpdated'));
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert(t('error'), t('profileUpdateError'));
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      if (!user) {
        Alert.alert(t('error'), 'No user logged in');
        return;
      }
      
      // Try to update or insert into Supabase users table
      // Update display name to include first and last name if not manually set
      const displayName = profileData.displayName || `${profileData.firstName} ${profileData.lastName}`.trim();
      
      const { error: upsertError } = await (supabase as any)
        .from('users')
        .upsert({
          id: user.id,
          email: user.email,
          first_name: profileData.firstName,
          last_name: profileData.lastName,
          display_name: displayName,
          phone: profileData.phone,
          bio: profileData.bio,
          location: profileData.location,
          birth_date: profileData.birthDate,
          emergency_contact: profileData.emergencyContact,
          emergency_contact_name: profileData.emergencyContactName,
          blood_type: profileData.bloodType,
          allergies: profileData.allergies,
          medications: profileData.medications,
          profile_image_url: profileData.profileImage,
          notifications_enabled: profileData.notificationsEnabled,
          location_sharing_enabled: profileData.locationSharingEnabled,
          dark_mode_enabled: profileData.darkModeEnabled,
          gender: profileData.gender,
          occupation: profileData.occupation,
          company: profileData.company,
          website: profileData.website,
          social_media: profileData.socialMedia,
          address: profileData.address,
          city: profileData.city,
          state: profileData.state,
          zip_code: profileData.zipCode,
          country: profileData.country,
          updated_at: new Date().toISOString(),
        });
      
      if (upsertError) {
        console.error('Error updating user profile in Supabase:', upsertError);
        // Fallback to AsyncStorage
        await AsyncStorage.setItem(`profile_${user.id}`, JSON.stringify(profileData));
      }
      
      // Also update auth metadata
      await updateProfile({
        displayName: profileData.displayName,
        phone: profileData.phone,
        bio: profileData.bio,
        location: profileData.location,
        birthDate: profileData.birthDate,
        emergencyContact: profileData.emergencyContact,
        emergencyContactName: profileData.emergencyContactName,
        bloodType: profileData.bloodType,
        allergies: profileData.allergies,
        medications: profileData.medications,
      });
      
      setEditing(false);
      Alert.alert(t('success'), t('profileUpdated'));
    } catch (error: any) {
      Alert.alert(t('error'), error.message);
    } finally {
      setSaving(false);
    }
  };
  
  const handleCancel = useCallback(() => {
    loadProfileData(); // This will re-fetch the original data
    setEditing(false);
  }, [user]); // Assuming loadProfileData is stable or depends on user

  const handleSignOut = () => {
    Alert.alert(
      t('signOut'),
      t('areYouSureSignOut'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('signOut'), style: 'destructive', onPress: () => signOut() },
      ]
    );
  };



  // Navigation handlers for menu items
  const handleNotifications = () => {
    router.push('/notifications');
  };
  
  const handlePrivacySecurity = () => {
    router.push('/privacy-security' as any);
  };
  

  
  const handleSavedPlaces = () => {
    router.push('/saved-places' as any);
  };
  
  const handleAchievements = () => {
    router.push('/achievements' as any);
  };
  
  const handleTrustedContacts = () => {
    router.push('/trusted-contacts' as any);
  };
  
  const handleHelpSupport = () => {
    router.push('/help-support' as any);
  };
  
  const handleTermsPolicies = () => {
    router.push('/terms-policies' as any);
  };
  
  const handleSettings = () => {
    router.push('/settings' as any);
  };

  const menuSections = [
    {
      title: t('account'),
      items: [
        { 
          icon: Bell, 
          label: t('notifications'), 
          onPress: handleNotifications 
        },
        { icon: Lock, label: t('privacySecurity'), onPress: handlePrivacySecurity },
        { icon: MapPin, label: t('savedPlaces'), onPress: handleSavedPlaces },
      ]
    },
    {
      title: t('community'),
      items: [
        { 
          icon: Award, 
          label: t('achievements'), 
          onPress: handleAchievements 
        },
        { 
          icon: Users, 
          label: t('trustedContacts'), 
          onPress: handleTrustedContacts 
        },
      ]
    },
    {
      title: t('support'),
      items: [
        { icon: HelpCircle, label: t('helpSupport'), onPress: handleHelpSupport },
        { icon: FileText, label: t('termsPolicies'), onPress: handleTermsPolicies },
        { icon: Settings, label: t('settings'), onPress: handleSettings },
      ]
    },
  ];

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#000000" />
      </View>
    );
  }

  // Tab switching animation
  const switchTab = (newTab: 'overview' | 'profile' | 'settings') => {
    if (newTab === activeTab) return;

    // Animate tab indicator
    const tabIndex = ['overview', 'profile', 'settings'].indexOf(newTab);
    Animated.timing(tabIndicatorAnim, {
      toValue: tabIndex,
      duration: 300,
      useNativeDriver: false,
    }).start();

    setActiveTab(newTab);
  };

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      {/* Compact Header */}
      <LinearGradient
        colors={isDark ? ['#1C1C1E', '#000000'] : ['#6C63FF', '#5A52E0']}
        style={[styles.compactHeader, { paddingTop: insets.top + 20 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            onPress={handleImagePicker}
            style={styles.compactAvatarContainer}
          >
            {profileData.profileImage ? (
              <Image
                source={{ uri: profileData.profileImage }}
                style={styles.compactAvatar}
              />
            ) : (
              <View style={[styles.compactAvatar, styles.compactAvatarPlaceholder]}>
                <User size={32} color="rgba(255, 255, 255, 0.7)" />
              </View>
            )}
            <View style={styles.cameraOverlay}>
              <Camera size={12} color="#6C63FF" />
            </View>
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.headerName}>
              {profileData.firstName && profileData.lastName
                ? `${profileData.firstName} ${profileData.lastName}`
                : profileData.displayName || 'User'}
            </Text>
            <Text style={styles.headerEmail}>{user?.email}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tab Navigation */}
      <View style={[styles.tabContainer, isDark && styles.tabContainerDark]}>
        <View style={styles.tabBar}>
          {[
            { key: 'overview', label: t('overview'), icon: Award },
            { key: 'profile', label: t('profile'), icon: User },
            { key: 'settings', label: t('settings'), icon: Settings },
          ].map((tab, index) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.key;

            return (
              <TouchableOpacity
                key={tab.key}
                style={styles.tabButton}
                onPress={() => switchTab(tab.key as any)}
              >
                <View style={[styles.tabIcon, isActive && styles.tabIconActive]}>
                  <IconComponent
                    size={20}
                    color={isActive ? '#6C63FF' : (isDark ? '#666' : '#8e8e93')}
                  />
                </View>
                <Text style={[
                  styles.tabLabel,
                  isActive && styles.tabLabelActive,
                  isDark && styles.tabLabelDark
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Animated.View
          style={[
            styles.tabIndicator,
            {
              transform: [{
                translateX: tabIndicatorAnim.interpolate({
                  inputRange: [0, 1, 2],
                  outputRange: I18nManager.isRTL
                    ? [(width / 3) * 2, width / 3, 0]
                    : [0, width / 3, (width / 3) * 2],
                }),
              }],
            },
          ]}
        />
      </View>

      {/* Tab Content */}
      <ScrollView
        style={styles.tabContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.tabContentContainer}
      >
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <View style={styles.tabSection}>
            {/* Enhanced Stats Dashboard */}
            <View style={[styles.statsDashboard, isDark && styles.statsDashboardDark]}>
              <Text style={[styles.dashboardTitle, isDark && styles.dashboardTitleDark]}>
                {t('yourImpact')}
              </Text>

              <View style={styles.statsGrid}>
                <View style={[styles.mainStatCard, isDark && styles.mainStatCardDark]}>
                  <LinearGradient
                    colors={['#4CAF50', '#66BB6A']}
                    style={styles.mainStatGradient}
                  >
                    <View style={styles.mainStatContent}>
                      <Text style={styles.mainStatNumber}>{stats.communityScore}</Text>
                      <Text style={styles.mainStatLabel}>{t('communityScore')}</Text>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${Math.min(stats.communityScore, 100)}%` }
                          ]}
                        />
                      </View>
                    </View>
                  </LinearGradient>
                </View>

                <View style={styles.secondaryStats}>
                  <View style={[styles.secondaryStatCard, isDark && styles.secondaryStatCardDark]}>
                    <View style={[styles.secondaryStatIcon, { backgroundColor: 'rgba(76, 175, 80, 0.1)' }]}>
                      <Heart size={20} color="#4CAF50" />
                    </View>
                    <View>
                      <Text style={[styles.secondaryStatNumber, isDark && styles.secondaryStatNumberDark]}>
                        {stats.vibesReported}
                      </Text>
                      <Text style={[styles.secondaryStatLabel, isDark && styles.secondaryStatLabelDark]}>
                        {t('vibesShared')}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.secondaryStatCard, isDark && styles.secondaryStatCardDark]}>
                    <View style={[styles.secondaryStatIcon, { backgroundColor: 'rgba(33, 150, 243, 0.1)' }]}>
                      <AlertTriangle size={20} color="#2196F3" />
                    </View>
                    <View>
                      <Text style={[styles.secondaryStatNumber, isDark && styles.secondaryStatNumberDark]}>
                        {stats.totalReports}
                      </Text>
                      <Text style={[styles.secondaryStatLabel, isDark && styles.secondaryStatLabelDark]}>
                        {t('totalReports')}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.secondaryStatCard, isDark && styles.secondaryStatCardDark]}>
                    <View style={[styles.secondaryStatIcon, { backgroundColor: 'rgba(255, 152, 0, 0.1)' }]}>
                      <Calendar size={20} color="#FF9800" />
                    </View>
                    <View>
                      <Text style={[styles.secondaryStatNumber, isDark && styles.secondaryStatNumberDark]}>
                        {stats.eventsReported}
                      </Text>
                      <Text style={[styles.secondaryStatLabel, isDark && styles.secondaryStatLabelDark]}>
                        {t('eventsReported')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Achievements Section */}
            <View style={[styles.achievementsSection, isDark && styles.achievementsSectionDark]}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>
                  Achievements
                </Text>
                <TouchableOpacity onPress={() => router.push('/achievements' as any)}>
                  <Text style={styles.viewAllLink}>View All</Text>
                </TouchableOpacity>
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.achievementsScroll}>
                {memoizedAchievements.map((achievement) => {
                  const IconComponent = achievement.icon;
                  return (
                    <View
                      key={achievement.id}
                      style={[
                        styles.achievementCard,
                        achievement.unlocked && styles.achievementCardUnlocked,
                        isDark && styles.achievementCardDark
                      ]}
                    >
                      <View style={[
                        styles.achievementIcon,
                        { backgroundColor: achievement.unlocked ? achievement.color + '20' : 'rgba(142, 142, 147, 0.1)' }
                      ]}>
                        <IconComponent
                          size={24}
                          color={achievement.unlocked ? achievement.color : '#8e8e93'}
                        />
                      </View>
                      <Text style={[
                        styles.achievementTitle,
                        achievement.unlocked && styles.achievementTitleUnlocked,
                        isDark && styles.achievementTitleDark
                      ]}>
                        {achievement.title}
                      </Text>
                      <Text style={[
                        styles.achievementDesc,
                        isDark && styles.achievementDescDark
                      ]}>
                        {achievement.description}
                      </Text>
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* Recent Activity */}
            <View style={[styles.recentActivitySection, isDark && styles.recentActivitySectionDark]}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>
                  Recent Activity
                </Text>
                {recentActivity.length > 3 && (
                  <TouchableOpacity onPress={() => router.push('/activity-history' as any)}>
                    <Text style={styles.viewAllLink}>View All</Text>
                  </TouchableOpacity>
                )}
              </View>

              {recentActivity.length > 0 ? (
                recentActivity.slice(0, 3).map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.activityCard, isDark && styles.activityCardDark]}
                    onPress={() => router.push(`/alert-details/${item.id}` as any)}
                  >
                    <View style={[styles.activityIcon, isDark && styles.activityIconDark]}>
                      {item.report_type === 'vibe' && <Heart size={16} color="#4CAF50" />}
                      {item.report_type === 'event' && <AlertTriangle size={16} color="#FF9800" />}
                      {item.report_type === 'sos' && <Shield size={16} color="#FF0000" />}
                    </View>
                    <View style={styles.activityInfo}>
                      <Text style={[styles.activityTitle, isDark && styles.activityTitleDark]} numberOfLines={1}>
                        {item.alert_type || item.description || `${item.report_type} report`}
                      </Text>
                      <Text style={[styles.activityTime, isDark && styles.activityTimeDark]}>
                        {new Date(item.created_at || item.timestamp).toLocaleDateString()}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={isDark ? "#666" : "#8e8e93"} />
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.emptyActivity}>
                  <AlertTriangle size={32} color={isDark ? "#666" : "#8e8e93"} />
                  <Text style={[styles.emptyActivityText, isDark && styles.emptyActivityTextDark]}>
                    {t('noActivityYet')}
                  </Text>
                  <Text style={[styles.emptyActivitySubtext, isDark && styles.emptyActivitySubtextDark]}>
                    {t('reportsWillAppearHere')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Profile Tab */}
        {activeTab === 'profile' && (
          <View style={styles.tabSection}>
            {/* Quick Profile Info */}
            <View style={[styles.profileSummary, isDark && styles.profileSummaryDark]}>
              <View style={styles.profileSummaryContent}>
                <Text style={[styles.profileSummaryName, isDark && styles.profileSummaryNameDark]}>
                  {profileData.firstName && profileData.lastName
                    ? `${profileData.firstName} ${profileData.lastName}`
                    : profileData.displayName || 'User'}
                </Text>
                <Text style={[styles.profileSummaryEmail, isDark && styles.profileSummaryEmailDark]}>
                  {user?.email}
                </Text>
                {profileData.bio && (
                  <Text style={[styles.profileSummaryBio, isDark && styles.profileSummaryBioDark]}>
                    {profileData.bio}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={[styles.editProfileButton, isDark && styles.editProfileButtonDark]}
                onPress={() => setEditing(true)}
              >
                <Edit3 size={16} color="#6C63FF" />
                <Text style={styles.editProfileText}>{t('editProfile')}</Text>
              </TouchableOpacity>
            </View>

            {/* Profile Information Cards */}
            <View style={styles.profileCards}>
              {/* Basic Information */}
              <View style={[styles.profileCard, isDark && styles.profileCardDark]}>
                <View style={styles.profileCardHeader}>
                  <User size={20} color="#6C63FF" />
                  <Text style={[styles.profileCardTitle, isDark && styles.profileCardTitleDark]}>
                    {t('basicInformation')}
                  </Text>
                </View>
                <View style={styles.profileCardContent}>
                  <View style={styles.profileField}>
                    <Text style={[styles.profileFieldLabel, isDark && styles.profileFieldLabelDark]}>
                      {t('fullName')}
                    </Text>
                    <Text style={[styles.profileFieldValue, isDark && styles.profileFieldValueDark]}>
                      {profileData.firstName && profileData.lastName
                        ? `${profileData.firstName} ${profileData.lastName}`
                        : t('notSet')}
                    </Text>
                  </View>
                  <View style={styles.profileField}>
                    <Text style={[styles.profileFieldLabel, isDark && styles.profileFieldLabelDark]}>
                      {t('phone')}
                    </Text>
                    <Text style={[styles.profileFieldValue, isDark && styles.profileFieldValueDark]}>
                      {profileData.phone || t('notSet')}
                    </Text>
                  </View>
                  <View style={styles.profileField}>
                    <Text style={[styles.profileFieldLabel, isDark && styles.profileFieldLabelDark]}>
                      {t('location')}
                    </Text>
                    <Text style={[styles.profileFieldValue, isDark && styles.profileFieldValueDark]}>
                      {profileData.city && profileData.country
                        ? `${profileData.city}, ${profileData.country}`
                        : profileData.location || t('notSet')}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Emergency Information */}
              <View style={[styles.profileCard, isDark && styles.profileCardDark]}>
                <View style={styles.profileCardHeader}>
                  <Shield size={20} color="#6C63FF" />
                  <Text style={[styles.profileCardTitle, isDark && styles.profileCardTitleDark]}>
                    {t('emergencyInformation')}
                  </Text>
                </View>
                <View style={styles.profileCardContent}>
                  <View style={styles.profileField}>
                    <Text style={[styles.profileFieldLabel, isDark && styles.profileFieldLabelDark]}>
                      {t('emergencyContact')}
                    </Text>
                    <Text style={[styles.profileFieldValue, isDark && styles.profileFieldValueDark]}>
                      {profileData.emergencyContactName || t('notSet')}
                    </Text>
                  </View>
                  <View style={styles.profileField}>
                    <Text style={[styles.profileFieldLabel, isDark && styles.profileFieldLabelDark]}>
                      {t('bloodType')}
                    </Text>
                    <Text style={[styles.profileFieldValue, isDark && styles.profileFieldValueDark]}>
                      {profileData.bloodType || t('notSet')}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <View style={styles.tabSection}>
            {/* Quick Settings */}
            <View style={[styles.settingsSection, isDark && styles.settingsSectionDark]}>
              <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>
                {t('preferences')}
              </Text>

              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <Bell size={20} color={isDark ? "#ffffff" : "#000000"} />
                  <Text style={[styles.settingLabel, isDark && styles.settingLabelDark]}>
                    Notifications
                  </Text>
                </View>
                <Switch
                  value={profileData.notificationsEnabled}
                  onValueChange={async (value) => {
                    const newData = { ...profileData, notificationsEnabled: value };
                    setProfileData(newData);
                    await AsyncStorage.setItem(`profile_${user?.id}`, JSON.stringify(newData));
                    if (user) {
                      await supabase.from('users').upsert({
                        id: user.id,
                        email: user.email || '',
                        notifications_enabled: value,
                        updated_at: new Date().toISOString(),
                      } as any);
                    }
                  }}
                  trackColor={{ false: '#767577', true: '#4CAF50' }}
                  thumbColor={profileData.notificationsEnabled ? '#ffffff' : '#f4f3f4'}
                />
              </View>

              <View style={styles.settingItem}>
                <View style={styles.settingLeft}>
                  <MapPin size={20} color={isDark ? "#ffffff" : "#000000"} />
                  <Text style={[styles.settingLabel, isDark && styles.settingLabelDark]}>
                    Location Sharing
                  </Text>
                </View>
                <Switch
                  value={profileData.locationSharingEnabled}
                  onValueChange={async (value) => {
                    const newData = { ...profileData, locationSharingEnabled: value };
                    setProfileData(newData);
                    await AsyncStorage.setItem(`profile_${user?.id}`, JSON.stringify(newData));
                    if (user) {
                      await supabase.from('users').upsert({
                        id: user.id,
                        email: user.email || '',
                        location_sharing_enabled: value,
                        updated_at: new Date().toISOString(),
                      } as any);
                    }
                  }}
                  trackColor={{ false: '#767577', true: '#4CAF50' }}
                  thumbColor={profileData.locationSharingEnabled ? '#ffffff' : '#f4f3f4'}
                />
              </View>
            </View>

            {/* Menu Sections */}
            <View style={[styles.menuSection, isDark && styles.menuSectionDark]}>
              <Text style={[styles.menuSectionTitle, isDark && styles.menuSectionTitleDark]}>
                {t('account')}
              </Text>
              {menuSections[0].items.map((item, itemIndex) => {
                const IconComponent = item.icon;
                return (
                  <TouchableOpacity
                    key={itemIndex}
                    style={[styles.menuItem, isDark && styles.menuItemDark]}
                    onPress={item.onPress}
                  >
                    <View style={styles.menuItemLeft}>
                      <View style={[styles.menuIconContainer, isDark && styles.menuIconContainerDark]}>
                        <IconComponent size={20} color={isDark ? "#ffffff" : "#000000"} />
                      </View>
                      <Text style={[styles.menuItemText, isDark && styles.menuItemTextDark]}>
                        {item.label}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={isDark ? "#666" : "#8e8e93"} />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.menuSection, isDark && styles.menuSectionDark]}>
              <Text style={[styles.menuSectionTitle, isDark && styles.menuSectionTitleDark]}>
                {t('community')}
              </Text>
              {menuSections[1].items.map((item, itemIndex) => {
                const IconComponent = item.icon;
                return (
                  <TouchableOpacity
                    key={itemIndex}
                    style={[styles.menuItem, isDark && styles.menuItemDark]}
                    onPress={item.onPress}
                  >
                    <View style={styles.menuItemLeft}>
                      <View style={[styles.menuIconContainer, isDark && styles.menuIconContainerDark]}>
                        <IconComponent size={20} color={isDark ? "#ffffff" : "#000000"} />
                      </View>
                      <Text style={[styles.menuItemText, isDark && styles.menuItemTextDark]}>
                        {item.label}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={isDark ? "#666" : "#8e8e93"} />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={[styles.menuSection, isDark && styles.menuSectionDark]}>
              <Text style={[styles.menuSectionTitle, isDark && styles.menuSectionTitleDark]}>
                {t('support')}
              </Text>
              {menuSections[2].items.map((item, itemIndex) => {
                const IconComponent = item.icon;
                return (
                  <TouchableOpacity
                    key={itemIndex}
                    style={[styles.menuItem, isDark && styles.menuItemDark]}
                    onPress={item.onPress}
                  >
                    <View style={styles.menuItemLeft}>
                      <View style={[styles.menuIconContainer, isDark && styles.menuIconContainerDark]}>
                        <IconComponent size={20} color={isDark ? "#ffffff" : "#000000"} />
                      </View>
                      <Text style={[styles.menuItemText, isDark && styles.menuItemTextDark]}>
                        {item.label}
                      </Text>
                    </View>
                    <ChevronRight size={20} color={isDark ? "#666" : "#8e8e93"} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              style={[styles.signOutButton, isDark && styles.signOutButtonDark]}
              onPress={handleSignOut}
            >
              <LogOut size={20} color="#ff4757" />
              <Text style={styles.signOutText}>{t('signOut')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Edit Profile Modal */}
      {editing && (
        <Modal
          visible={editing}
          transparent
          animationType="slide"
          onRequestClose={() => setEditing(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.editModalContent, isDark && styles.editModalContentDark]}>
              <View style={styles.editModalHeader}>
                <Text style={[styles.editModalTitle, isDark && styles.editModalTitleDark]}>
                  {t('editProfile')}
                </Text>
                <TouchableOpacity onPress={() => setEditing(false)}>
                  <X size={24} color={isDark ? "#ffffff" : "#000000"} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.editModalScroll}>
                <View style={styles.editForm}>
                  <Text style={[styles.editSectionTitle, isDark && styles.editSectionTitleDark]}>
                    {t('basicInformation')}
                  </Text>

                  <View style={styles.editFieldGroup}>
                    <View style={styles.editField}>
                      <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                        {t('firstName')}
                      </Text>
                      <TextInput
                        style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                        value={profileData.firstName}
                        onChangeText={(text) => setProfileData(prev => ({ ...prev, firstName: text }))}
                        placeholder={t('enterFirstName')}
                      />
                    </View>

                    <View style={styles.editField}>
                      <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                        {t('lastName')}
                      </Text>
                      <TextInput
                        style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                        value={profileData.lastName}
                        onChangeText={(text) => setProfileData(prev => ({ ...prev, lastName: text }))}
                        placeholder={t('enterLastName')}
                      />
                    </View>
                  </View>

                  <View style={styles.editField}>
                    <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                      {t('bio')}
                    </Text>
                    <TextInput
                      style={[styles.editFieldInput, styles.editFieldTextArea, isDark && styles.editFieldInputDark]}
                      value={profileData.bio}
                      onChangeText={(text) => setProfileData(prev => ({ ...prev, bio: text }))}
                      placeholder={t('tellAboutYourself')}
                      multiline
                      maxLength={150}
                    />
                    <Text style={[styles.characterCount, isDark && styles.characterCountDark]}>
                      {profileData.bio.length}/150
                    </Text>
                  </View>

                  <View style={styles.editField}>
                    <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                      {t('phone')}
                    </Text>
                    <TextInput
                      style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                      value={profileData.phone}
                      onChangeText={(text) => setProfileData(prev => ({ ...prev, phone: text }))}
                      placeholder="+1 (555) 123-4567"
                      keyboardType="phone-pad"
                    />
                  </View>

                  <Text style={[styles.editSectionTitle, isDark && styles.editSectionTitleDark, { marginTop: 24 }]}>
                    {t('emergencyInformation')}
                  </Text>

                  <View style={styles.editField}>
                    <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                      {t('emergencyContactName')}
                    </Text>
                    <TextInput
                      style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                      value={profileData.emergencyContactName}
                      onChangeText={(text) => setProfileData(prev => ({ ...prev, emergencyContactName: text }))}
                      placeholder={t('contactName')}
                    />
                  </View>

                  <View style={styles.editField}>
                    <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                      {t('emergencyPhone')}
                    </Text>
                    <TextInput
                      style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                      value={profileData.emergencyContact}
                      onChangeText={(text) => setProfileData(prev => ({ ...prev, emergencyContact: text }))}
                      placeholder={t('emergencyPhoneNumber')}
                      keyboardType="phone-pad"
                    />
                  </View>

                  <View style={styles.editField}>
                    <Text style={[styles.editFieldLabel, isDark && styles.editFieldLabelDark]}>
                      {t('bloodType')}
                    </Text>
                    <TextInput
                      style={[styles.editFieldInput, isDark && styles.editFieldInputDark]}
                      value={profileData.bloodType}
                      onChangeText={(text) => setProfileData(prev => ({ ...prev, bloodType: text }))}
                      placeholder="e.g., O+"
                    />
                  </View>
                </View>
              </ScrollView>

              <View style={styles.editModalActions}>
                <TouchableOpacity
                  style={[styles.editCancelButton, isDark && styles.editCancelButtonDark]}
                  onPress={() => setEditing(false)}
                >
                  <Text style={[styles.editCancelText, isDark && styles.editCancelTextDark]}>
                    {t('cancel')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.editSaveButton, isDark && styles.editSaveButtonDark]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.editSaveText}>{t('saveChanges')}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};
