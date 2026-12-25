// Haptic Feedback Utility Library
// Provides subtle, high-quality haptic feedback for various user interactions

export interface HapticPattern {
  duration: number | number[]
  intensity?: 'light' | 'medium' | 'heavy'
  description: string
}

export class HapticFeedback {
  private static instance: HapticFeedback
  private isSupported: boolean = false
  private isEnabled: boolean = true

  private constructor() {
    // Check if we're in a browser environment
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      this.isSupported = 'vibrate' in navigator && typeof navigator.vibrate === 'function'
      
      // Check user preference for reduced motion
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReducedMotion) {
        this.isEnabled = false
      }
    }
  }

  static getInstance(): HapticFeedback {
    if (!HapticFeedback.instance) {
      HapticFeedback.instance = new HapticFeedback()
    }
    return HapticFeedback.instance
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.isSupported || !this.isEnabled || typeof navigator === 'undefined') return
    
    try {
      navigator.vibrate(pattern)
    } catch (error) {
      console.warn('Haptic feedback failed:', error)
    }
  }

  // Basic interaction feedbacks
  tap(): void {
    this.vibrate(8) // Very subtle tap - 8ms
  }

  lightTap(): void {
    this.vibrate(5) // Ultra-light tap - 5ms
  }

  mediumTap(): void {
    this.vibrate(15) // Medium tap - 15ms
  }

  heavyTap(): void {
    this.vibrate(25) // Heavy tap - 25ms
  }

  // UI interaction feedbacks
  buttonPress(): void {
    this.vibrate(10) // Button press - 10ms
  }

  buttonRelease(): void {
    this.vibrate(5) // Button release - 5ms
  }

  toggle(): void {
    this.vibrate([8, 20, 8]) // Toggle pattern
  }

  swipe(): void {
    this.vibrate([5, 10, 5]) // Swipe gesture
  }

  scroll(): void {
    this.vibrate(3) // Very subtle scroll feedback
  }

  // Navigation feedbacks
  navigationTap(): void {
    this.vibrate(12) // Navigation item tap
  }

  pageTransition(): void {
    this.vibrate([10, 30, 10]) // Page transition
  }

  modalOpen(): void {
    this.vibrate([8, 15, 8]) // Modal opening
  }

  modalClose(): void {
    this.vibrate([8, 10, 5]) // Modal closing
  }

  // Form interaction feedbacks
  inputFocus(): void {
    this.vibrate(6) // Input field focus
  }

  inputBlur(): void {
    this.vibrate(4) // Input field blur
  }

  formSubmit(): void {
    this.vibrate([10, 20, 10, 20, 10]) // Form submission
  }

  // Status feedbacks
  success(): void {
    this.vibrate([15, 50, 15, 50, 15]) // Success pattern
  }

  error(): void {
    this.vibrate([30, 50, 30, 50, 30]) // Error pattern
  }

  warning(): void {
    this.vibrate([20, 40, 20]) // Warning pattern
  }

  info(): void {
    this.vibrate([10, 30, 10]) // Info pattern
  }

  // Communication feedbacks
  messageReceived(): void {
    this.vibrate([8, 20, 8, 20, 8]) // Message received
  }

  messageSent(): void {
    this.vibrate([10, 15, 10]) // Message sent
  }

  notification(): void {
    this.vibrate([15, 100, 15, 100, 15]) // Notification pattern
  }

  typing(): void {
    this.vibrate(4) // Typing feedback
  }

  // Task and productivity feedbacks
  taskComplete(): void {
    this.vibrate([20, 50, 20, 100, 20]) // Task completion
  }

  taskCreate(): void {
    this.vibrate([10, 30, 10]) // Task creation
  }

  taskUpdate(): void {
    this.vibrate([8, 25, 8]) // Task update
  }

  // Selection and interaction feedbacks
  select(): void {
    this.vibrate(8) // Item selection
  }

  deselect(): void {
    this.vibrate(5) // Item deselection
  }

  drag(): void {
    this.vibrate(6) // Drag start
  }

  drop(): void {
    this.vibrate([8, 15, 8]) // Drop action
  }

  // Loading and progress feedbacks
  loadingStart(): void {
    this.vibrate([5, 10, 5]) // Loading start
  }

  loadingComplete(): void {
    this.vibrate([10, 20, 10]) // Loading complete
  }

  refresh(): void {
    this.vibrate([8, 30, 8, 30, 8]) // Pull to refresh
  }

  // Settings and preferences
  enable(): void {
    this.isEnabled = true
    this.vibrate([10, 20, 10]) // Haptic enabled confirmation
  }

  disable(): void {
    this.vibrate([15, 30, 15]) // Haptic disabled confirmation
    this.isEnabled = false
  }

  isHapticSupported(): boolean {
    return this.isSupported
  }

  isHapticEnabled(): boolean {
    return this.isEnabled && this.isSupported
  }

  // Custom pattern method for specific use cases
  custom(pattern: number | number[]): void {
    this.vibrate(pattern)
  }
}

// Export singleton instance - only create in browser environment
export const haptic = typeof window !== 'undefined' ? HapticFeedback.getInstance() : null

// Export convenience functions for common patterns
export const hapticFeedback = {
  // Basic interactions
  tap: () => haptic?.tap(),
  lightTap: () => haptic?.lightTap(),
  mediumTap: () => haptic?.mediumTap(),
  heavyTap: () => haptic?.heavyTap(),
  
  // UI interactions
  button: () => haptic?.buttonPress(),
  toggle: () => haptic?.toggle(),
  swipe: () => haptic?.swipe(),
  scroll: () => haptic?.scroll(),
  
  // Navigation
  navigate: () => haptic?.navigationTap(),
  pageChange: () => haptic?.pageTransition(),
  modal: {
    open: () => haptic?.modalOpen(),
    close: () => haptic?.modalClose()
  },
  
  // Forms
  input: {
    focus: () => haptic?.inputFocus(),
    blur: () => haptic?.inputBlur(),
    submit: () => haptic?.formSubmit()
  },
  
  // Status
  success: () => haptic?.success(),
  error: () => haptic?.error(),
  warning: () => haptic?.warning(),
  info: () => haptic?.info(),
  
  // Communication
  message: {
    received: () => haptic?.messageReceived(),
    sent: () => haptic?.messageSent(),
    typing: () => haptic?.typing()
  },
  notification: () => haptic?.notification(),
  
  // Tasks
  task: {
    complete: () => haptic?.taskComplete(),
    create: () => haptic?.taskCreate(),
    update: () => haptic?.taskUpdate()
  },
  
  // Selection
  select: () => haptic?.select(),
  deselect: () => haptic?.deselect(),
  
  // Loading
  loading: {
    start: () => haptic?.loadingStart(),
    complete: () => haptic?.loadingComplete()
  },
  refresh: () => haptic?.refresh(),
  
  // Utility
  custom: (pattern: number | number[]) => haptic?.custom(pattern),
  isSupported: () => haptic?.isHapticSupported() ?? false,
  isEnabled: () => haptic?.isHapticEnabled() ?? false,
  enable: () => haptic?.enable(),
  disable: () => haptic?.disable()
} 