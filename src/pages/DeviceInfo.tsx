import {
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonPage,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonItem,
  IonLabel,
  IonButton,
  IonIcon,
  IonSpinner,
  IonToast
} from '@ionic/react';
import { refreshOutline, checkmarkCircleOutline, shareOutline, copyOutline, phonePortraitOutline, documentTextOutline, sunnyOutline, moonOutline, volumeHighOutline, settingsOutline } from 'ionicons/icons';
import { useEffect, useState } from 'react';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';
import { Device } from '@capacitor/device';
import { Share } from '@capacitor/share';
import { Clipboard } from '@capacitor/clipboard';
import './Page.css';

interface DeviceInfo {
  model: string;
  platform: string;
  operatingSystem: string;
  osVersion: string;
  manufacturer: string;
  isVirtual: boolean;
  memUsed?: number;
  diskFree?: number;
  diskTotal?: number;
}

const DeviceInfo: React.FC = () => {
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [loadingDevice, setLoadingDevice] = useState(false);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [showToast, setShowToast] = useState(false);
  const [platform, setPlatform] = useState<string>('');
  const [hapticsSupported, setHapticsSupported] = useState<boolean>(false);
  const [clipboardContent, setClipboardContent] = useState<string>('');
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [brightness, setBrightness] = useState<number | null>(null);
  const [systemPreferences, setSystemPreferences] = useState<any>(null);

  useEffect(() => {
    // Detect platform
    const platformInfo = Capacitor.getPlatform();
    setPlatform(platformInfo);
    
    // Haptics are only fully supported on iOS and Android native apps
    // On web/macOS, they may not work or have limited support
    setHapticsSupported(platformInfo === 'ios' || platformInfo === 'android');
    
    loadDeviceInfo();
    loadSystemPreferences();
    
    // Detect dark mode using media query
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    setDarkMode(darkModeQuery.matches);
    
    const handleDarkModeChange = (e: MediaQueryListEvent | MediaQueryList) => {
      const matches = 'matches' in e ? e.matches : (e as MediaQueryList).matches;
      setDarkMode(matches);
    };
    
    // Listen for dark mode changes
    if (darkModeQuery.addEventListener) {
      darkModeQuery.addEventListener('change', handleDarkModeChange as EventListener);
    } else {
      // Fallback for older browsers
      darkModeQuery.addListener(handleDarkModeChange);
    }
    
    return () => {
      // Cleanup dark mode listener
      if (darkModeQuery.removeEventListener) {
        darkModeQuery.removeEventListener('change', handleDarkModeChange as EventListener);
      } else if (darkModeQuery.removeListener) {
        darkModeQuery.removeListener(handleDarkModeChange);
      }
    };
  }, []);

  const loadDeviceInfo = async () => {
    setLoadingDevice(true);
    try {
      const [deviceId, deviceInfo, deviceBattery] = await Promise.all([
        Device.getId(),
        Device.getInfo(),
        Device.getBatteryInfo().catch(() => null)
      ]);

      setDeviceInfo({
        model: deviceInfo.model || 'Unknown',
        platform: deviceInfo.platform,
        operatingSystem: deviceInfo.operatingSystem,
        osVersion: deviceInfo.osVersion,
        manufacturer: deviceInfo.manufacturer || 'Unknown',
        isVirtual: deviceInfo.isVirtual || false,
        memUsed: deviceBattery?.batteryLevel ? Math.round(deviceBattery.batteryLevel * 100) : undefined
      });

      console.log('Device Info:', deviceInfo);
      console.log('Device ID:', deviceId);
    } catch (error) {
      console.error('Error loading device info:', error);
      showFeedback('Error loading device info');
    } finally {
      setLoadingDevice(false);
    }
  };

  const loadSystemPreferences = () => {
    try {
      // Detect dark mode
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      setDarkMode(isDark);

      // Try to get screen brightness (web API - limited support)
      if ('screen' in window && 'brightness' in (window as any).screen) {
        const screenBrightness = (window as any).screen.brightness;
        setBrightness(screenBrightness);
      } else {
        // On web/macOS, we can't directly access brightness, but we can show it's not available
        setBrightness(null);
      }

      // Collect system preferences
      const preferences: any = {
        darkMode: isDark,
        prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        prefersReducedTransparency: window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
        colorScheme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
        colorDepth: window.screen.colorDepth,
        pixelRatio: window.devicePixelRatio || 1
      };

      setSystemPreferences(preferences);
      console.log('System Preferences:', preferences);
    } catch (error) {
      console.error('Error loading system preferences:', error);
    }
  };

  const showFeedback = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
  };


  const handleHapticTest = async (style: ImpactStyle) => {
    const styleNames = {
      [ImpactStyle.Light]: 'Light',
      [ImpactStyle.Medium]: 'Medium',
      [ImpactStyle.Heavy]: 'Heavy'
    };
    
    try {
      await Haptics.impact({ style });
      const styleName = styleNames[style] || 'Unknown';
      console.log(`✅ Haptic feedback triggered: ${styleName} impact`);
      showFeedback(`${styleName} haptic feedback triggered!`);
    } catch (error) {
      console.log('⚠️ Haptic feedback not available on this platform');
      showFeedback('Haptic feedback not supported on macOS/web');
    }
  };

  const handleCopyToClipboard = async () => {
    try {
      if (!deviceInfo) {
        showFeedback('Please load device info first');
        return;
      }

      let copyText = `=== DEVICE INFORMATION ===\n` +
        `Model: ${deviceInfo.model}\n` +
        `Manufacturer: ${deviceInfo.manufacturer}\n` +
        `OS: ${deviceInfo.operatingSystem} ${deviceInfo.osVersion}\n` +
        `Platform: ${deviceInfo.platform}\n` +
        `Virtual Device: ${deviceInfo.isVirtual ? 'Yes' : 'No'}\n`;
      
      if (deviceInfo.memUsed !== undefined) {
        copyText += `Battery Level: ${deviceInfo.memUsed}%\n`;
      }

      if (systemPreferences) {
        copyText += `\n=== SYSTEM PREFERENCES ===\n` +
          `Color Scheme: ${systemPreferences.colorScheme}\n` +
          `Screen: ${systemPreferences.screenWidth} × ${systemPreferences.screenHeight}px\n` +
          `Pixel Ratio: ${systemPreferences.pixelRatio}x\n`;
      }

      copyText += `\nCopied at: ${new Date().toLocaleString()}`;

      await Clipboard.write({
        string: copyText
      });

      const { value } = await Clipboard.read();
      console.log('✅ Copied to clipboard:', value);

      try {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } catch {}

      showFeedback('Copied to clipboard!');
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      showFeedback('Error copying to clipboard');
    }
  };

  const handleShare = async () => {
    try {
      if (!deviceInfo) {
        showFeedback('Please load device info first');
        return;
      }

      const shareText = `Device: ${deviceInfo.model}\nOS: ${deviceInfo.operatingSystem} ${deviceInfo.osVersion}\nPlatform: ${deviceInfo.platform}`;
      
      await Share.share({
        title: 'Device Information',
        text: shareText,
        dialogTitle: 'Share Device Info'
      });

      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {}
      
      showFeedback('Shared successfully!');
    } catch (error: any) {
      if (error.message && error.message.includes('cancel')) {
        console.log('Share cancelled by user');
      } else {
        console.error('Error sharing:', error);
        showFeedback('Error sharing info');
      }
    }
  };

  const handleReadClipboard = async () => {
    try {
      const { value, type } = await Clipboard.read();
      setClipboardContent(value);
      console.log('📋 Clipboard content:', value);
      console.log('📋 Clipboard type:', type);
      
      if (value) {
        showFeedback(`Clipboard: ${value.substring(0, 50)}${value.length > 50 ? '...' : ''}`);
      } else {
        showFeedback('Clipboard is empty');
      }

      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {}
    } catch (error) {
      console.error('Error reading clipboard:', error);
      showFeedback('Error reading clipboard');
    }
  };

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>Device & App Info</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Device & App Info</IonTitle>
          </IonToolbar>
        </IonHeader>

        <div style={{ padding: '16px' }}>
          <IonCard>
            <IonCardHeader>
              <IonCardTitle>
                <IonIcon icon={phonePortraitOutline} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Device Information
              </IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              {loadingDevice ? (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <IonSpinner />
                </div>
              ) : deviceInfo ? (
                <>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Model</h3>
                      <p>{deviceInfo.model}</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Manufacturer</h3>
                      <p>{deviceInfo.manufacturer}</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Operating System</h3>
                      <p>{deviceInfo.operatingSystem} {deviceInfo.osVersion}</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Platform</h3>
                      <p style={{ textTransform: 'capitalize' }}>{deviceInfo.platform}</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Virtual Device</h3>
                      <p style={{ color: deviceInfo.isVirtual ? 'orange' : 'green' }}>
                        {deviceInfo.isVirtual ? 'Yes (Simulator/Emulator)' : 'No (Real Device)'}
                      </p>
                    </IonLabel>
                  </IonItem>
                  {deviceInfo.memUsed !== undefined && (
                    <IonItem lines="none">
                      <IonLabel>
                        <h3>Battery Level</h3>
                        <p>{deviceInfo.memUsed}%</p>
                      </IonLabel>
                    </IonItem>
                  )}
                </>
              ) : (
                <p>No device information available</p>
              )}
              
              <IonButton expand="block" onClick={loadDeviceInfo} style={{ marginTop: '16px' }}>
                <IonIcon icon={refreshOutline} slot="start" />
                Refresh Device Info
              </IonButton>
            </IonCardContent>
          </IonCard>

          <IonCard style={{ marginTop: '16px' }}>
            <IonCardHeader>
              <IonCardTitle>
                <IonIcon icon={settingsOutline} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                System Preferences
              </IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <IonItem lines="none">
                <IonIcon 
                  icon={darkMode ? moonOutline : sunnyOutline} 
                  slot="start" 
                  style={{ fontSize: '24px', color: darkMode ? '#4c8dff' : '#ffc409' }}
                />
                <IonLabel>
                  <h3>Color Scheme</h3>
                  <p style={{ color: darkMode ? '#4c8dff' : '#ffc409' }}>
                    {darkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
                  </p>
                </IonLabel>
              </IonItem>

              <IonItem lines="none">
                <IonIcon icon={sunnyOutline} slot="start" />
                <IonLabel>
                  <h3>Screen Brightness</h3>
                  <p>
                    {brightness !== null 
                      ? `${Math.round(brightness * 100)}%` 
                      : 'Not accessible (requires native app)'}
                  </p>
                </IonLabel>
              </IonItem>

              <IonItem lines="none">
                <IonIcon icon={volumeHighOutline} slot="start" />
                <IonLabel>
                  <h3>Volume</h3>
                  <p style={{ color: 'orange' }}>
                    Not accessible (requires native plugin)
                  </p>
                </IonLabel>
              </IonItem>

              {systemPreferences && (
                <>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Screen Resolution</h3>
                      <p>{systemPreferences.screenWidth} × {systemPreferences.screenHeight}px</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Color Depth</h3>
                      <p>{systemPreferences.colorDepth} bits</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Pixel Ratio</h3>
                      <p>{systemPreferences.pixelRatio}x</p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Reduced Motion</h3>
                      <p style={{ color: systemPreferences.prefersReducedMotion ? 'green' : 'gray' }}>
                        {systemPreferences.prefersReducedMotion ? 'Enabled' : 'Disabled'}
                      </p>
                    </IonLabel>
                  </IonItem>
                  <IonItem lines="none">
                    <IonLabel>
                      <h3>Reduced Transparency</h3>
                      <p style={{ color: systemPreferences.prefersReducedTransparency ? 'green' : 'gray' }}>
                        {systemPreferences.prefersReducedTransparency ? 'Enabled' : 'Disabled'}
                      </p>
                    </IonLabel>
                  </IonItem>
                </>
              )}

              <IonButton 
                expand="block" 
                onClick={loadSystemPreferences} 
                style={{ marginTop: '16px' }}
              >
                <IonIcon icon={refreshOutline} slot="start" />
                Refresh Preferences
              </IonButton>

              <p style={{ marginTop: '16px', fontSize: '0.85em', color: 'gray', fontStyle: 'italic' }}>
                💡 Note: Brightness and volume control require native plugins. 
                Dark mode detection works on all platforms.
              </p>
            </IonCardContent>
          </IonCard>

          <IonCard style={{ marginTop: '16px' }}>
            <IonCardHeader>
              <IonCardTitle>
                <IonIcon icon={documentTextOutline} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                Clipboard Test
              </IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p style={{ marginBottom: '16px' }}>
                Test clipboard functionality. Copy app/device info or read what's currently in your clipboard.
              </p>
              <IonButton 
                expand="block" 
                onClick={handleReadClipboard}
                style={{ marginBottom: '8px' }}
                color="medium"
              >
                <IonIcon icon={documentTextOutline} slot="start" />
                Read Clipboard
              </IonButton>
              {clipboardContent && (
                <div style={{ 
                  marginTop: '16px', 
                  padding: '12px', 
                  backgroundColor: '#f4f5f8', 
                  borderRadius: '8px',
                  fontSize: '0.9em',
                  maxHeight: '200px',
                  overflow: 'auto'
                }}>
                  <strong>Clipboard Content:</strong>
                  <pre style={{ 
                    whiteSpace: 'pre-wrap', 
                    wordBreak: 'break-word',
                    marginTop: '8px',
                    fontFamily: 'monospace',
                    fontSize: '0.85em'
                  }}>
                    {clipboardContent}
                  </pre>
                </div>
              )}
            </IonCardContent>
          </IonCard>

          <IonCard style={{ marginTop: '16px' }}>
            <IonCardHeader>
              <IonCardTitle>Haptic Feedback Test</IonCardTitle>
            </IonCardHeader>
            <IonCardContent>
              <p style={{ marginBottom: '16px' }}>
                Test different haptic feedback styles using Capacitor Haptics API.
                {!hapticsSupported && (
                  <span style={{ display: 'block', marginTop: '8px', color: 'orange', fontSize: '0.9em' }}>
                    ⚠️ On macOS/web, haptics may not be felt, but you'll see visual feedback and console logs.
                  </span>
                )}
              </p>
              <IonButton 
                expand="block" 
                onClick={() => handleHapticTest(ImpactStyle.Light)}
                style={{ marginBottom: '8px' }}
              >
                Light Impact
              </IonButton>
              <IonButton 
                expand="block" 
                onClick={() => handleHapticTest(ImpactStyle.Medium)}
                style={{ marginBottom: '8px' }}
              >
                Medium Impact
              </IonButton>
              <IonButton 
                expand="block" 
                onClick={() => handleHapticTest(ImpactStyle.Heavy)}
                style={{ marginBottom: '8px' }}
              >
                Heavy Impact
              </IonButton>
            </IonCardContent>
          </IonCard>
        </div>

        <IonToast
          isOpen={showToast}
          onDidDismiss={() => setShowToast(false)}
          message={toastMessage}
          duration={2000}
          position="bottom"
          icon={checkmarkCircleOutline}
        />
      </IonContent>
    </IonPage>
  );
};

export default DeviceInfo;

