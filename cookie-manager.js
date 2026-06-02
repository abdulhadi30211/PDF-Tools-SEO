// Cookie Management and User Tracking System
class CookieManager {
    constructor() {
        this.init();
    }

    init() {
        this.checkCookieConsent();
        this.setupEventListeners();
        this.trackUserBehavior();
    }

    // Check if user has given cookie consent
    checkCookieConsent() {
        const consent = localStorage.getItem('cookieConsent');
        if (!consent) {
            this.showCookieBanner();
        } else if (consent === 'accepted') {
            this.initializeTracking();
        }
    }

    // Show cookie consent banner
    showCookieBanner() {
        const banner = document.createElement('div');
        banner.id = 'cookieConsentBanner';
        banner.className = 'cookie-consent-banner';
        banner.innerHTML = `
            <div class="cookie-content">
                <h3>We Value Your Privacy</h3>
                <p>We use cookies to enhance your experience, analyze site traffic, and understand user needs. By continuing to use our site, you agree to our use of cookies.</p>
                <div class="cookie-actions">
                    <button class="btn accept-all" onclick="cookieManager.acceptAllCookies()">Accept All</button>
                    <button class="btn reject-all" onclick="cookieManager.rejectAllCookies()">Reject All</button>
                    <button class="btn preferences" onclick="cookieManager.showPreferences()">Preferences</button>
                </div>
            </div>
        `;
        document.body.appendChild(banner);
    }

    // Accept all cookies
    acceptAllCookies() {
        localStorage.setItem('cookieConsent', 'accepted');
        localStorage.setItem('analyticsCookies', 'true');
        localStorage.setItem('preferenceCookies', 'true');
        localStorage.setItem('functionalCookies', 'true');
        this.hideCookieBanner();
        this.initializeTracking();
        this.sendConsentData('accepted_all');
    }

    // Reject all cookies
    rejectAllCookies() {
        localStorage.setItem('cookieConsent', 'rejected');
        localStorage.setItem('analyticsCookies', 'false');
        localStorage.setItem('preferenceCookies', 'false');
        localStorage.setItem('functionalCookies', 'false');
        this.hideCookieBanner();
        this.sendConsentData('rejected_all');
    }

    // Show cookie preferences
    showPreferences() {
        this.hideCookieBanner();
        this.showPreferenceModal();
    }

    // Hide cookie banner
    hideCookieBanner() {
        const banner = document.getElementById('cookieConsentBanner');
        if (banner) {
            banner.remove();
        }
    }

    // Show detailed preferences modal
    showPreferenceModal() {
        const modal = document.createElement('div');
        modal.id = 'cookiePreferencesModal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Cookie Preferences</h2>
                    <span class="close" onclick="cookieManager.closePreferences()">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="cookie-category">
                        <h3>Essential Cookies</h3>
                        <p>These cookies are necessary for the website to function properly.</p>
                        <label class="switch">
                            <input type="checkbox" checked disabled>
                            <span class="slider"></span>
                        </label>
                        <span>Always Active</span>
                    </div>
                    
                    <div class="cookie-category">
                        <h3>Analytics Cookies</h3>
                        <p>These cookies help us understand how visitors interact with our website.</p>
                        <label class="switch">
                            <input type="checkbox" id="analyticsToggle" ${localStorage.getItem('analyticsCookies') === 'true' ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>
                    
                    <div class="cookie-category">
                        <h3>Preference Cookies</h3>
                        <p>These cookies enable the website to provide enhanced functionality and personalization.</p>
                        <label class="switch">
                            <input type="checkbox" id="preferenceToggle" ${localStorage.getItem('preferenceCookies') === 'true' ? 'checked' : ''}>
                            <span class="slider"></span>
                        </label>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn save-preferences" onclick="cookieManager.savePreferences()">Save Preferences</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
    }

    // Close preferences modal
    closePreferences() {
        const modal = document.getElementById('cookiePreferencesModal');
        if (modal) {
            modal.remove();
            document.body.style.overflow = 'auto';
        }
    }

    // Save user preferences
    savePreferences() {
        const analyticsEnabled = document.getElementById('analyticsToggle').checked;
        const preferenceEnabled = document.getElementById('preferenceToggle').checked;
        
        localStorage.setItem('analyticsCookies', analyticsEnabled.toString());
        localStorage.setItem('preferenceCookies', preferenceEnabled.toString());
        localStorage.setItem('cookieConsent', 'custom');
        
        this.closePreferences();
        this.initializeTracking();
        this.sendConsentData('custom_preferences');
    }

    // Initialize tracking based on user preferences
    initializeTracking() {
        if (localStorage.getItem('analyticsCookies') === 'true') {
            this.setupAnalytics();
        }
        if (localStorage.getItem('preferenceCookies') === 'true') {
            this.setupPreferences();
        }
        this.setupEssentialTracking();
    }

    // Setup analytics tracking
    setupAnalytics() {
        // User behavior tracking
        this.trackPageViews();
        this.trackClickEvents();
        this.trackScrollDepth();
        this.trackTimeOnPage();
    }

    // Setup preference tracking
    setupPreferences() {
        this.trackUserPreferences();
        this.rememberUserChoices();
    }

    // Setup essential tracking (always active)
    setupEssentialTracking() {
        this.createUserSession();
        this.trackTechnicalInfo();
    }

    // Event listeners setup
    setupEventListeners() {
        // Track various user interactions
        document.addEventListener('click', (e) => this.handleUserClick(e));
        document.addEventListener('scroll', () => this.handleScroll(), { passive: true });
        window.addEventListener('beforeunload', () => this.handlePageExit());
    }

    // Handle user clicks for behavior analysis
    handleUserClick(event) {
        const target = event.target;
        const clickData = {
            elementType: target.tagName,
            elementClass: target.className,
            elementId: target.id,
            textContent: target.textContent?.substring(0, 50),
            timestamp: new Date().toISOString(),
            pageUrl: window.location.href
        };

        if (localStorage.getItem('analyticsCookies') === 'true') {
            this.storeEventData('clicks', clickData);
        }
    }

    // Handle scroll events
    handleScroll() {
        const scrollPercent = Math.round(
            (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
        );
        
        if (scrollPercent % 25 === 0 && scrollPercent > 0) {
            const scrollData = {
                scrollDepth: scrollPercent,
                timestamp: new Date().toISOString(),
                pageUrl: window.location.href
            };
            
            if (localStorage.getItem('analyticsCookies') === 'true') {
                this.storeEventData('scroll_depth', scrollData);
            }
        }
    }

    // Handle page exit
    handlePageExit() {
        const exitData = {
            timeSpent: Date.now() - this.sessionStartTime,
            exitPoint: window.scrollY,
            timestamp: new Date().toISOString()
        };
        
        if (localStorage.getItem('analyticsCookies') === 'true') {
            this.storeEventData('page_exit', exitData);
        }
    }

    // Track page views
    trackPageViews() {
        const pageViewData = {
            url: window.location.href,
            referrer: document.referrer,
            userAgent: navigator.userAgent,
            screenWidth: screen.width,
            screenHeight: screen.height,
            timestamp: new Date().toISOString()
        };
        
        this.storeEventData('page_views', pageViewData);
    }

    // Track click events
    trackClickEvents() {
        // Already handled in handleUserClick
    }

    // Track scroll depth
    trackScrollDepth() {
        // Already handled in handleScroll
    }

    // Track time on page
    trackTimeOnPage() {
        this.sessionStartTime = Date.now();
        setInterval(() => {
            if (localStorage.getItem('analyticsCookies') === 'true') {
                const timeData = {
                    currentTimeOnPage: Date.now() - this.sessionStartTime,
                    timestamp: new Date().toISOString(),
                    pageUrl: window.location.href
                };
                this.storeEventData('time_spent', timeData);
            }
        }, 30000); // Every 30 seconds
    }

    // Track user preferences and behavior
    trackUserBehavior() {
        // Track feature usage
        this.trackFeatureUsage();
        
        // Track user journey
        this.trackUserJourney();
        
        // Track conversion events
        this.trackConversions();
    }

    // Track which features users interact with
    trackFeatureUsage() {
        // Monitor PDF processing events
        document.addEventListener('pdfProcessStart', (e) => {
            this.storeEventData('feature_usage', {
                feature: 'pdf_processing',
                action: 'started',
                timestamp: new Date().toISOString()
            });
        });
        
        document.addEventListener('pdfProcessComplete', (e) => {
            this.storeEventData('feature_usage', {
                feature: 'pdf_processing',
                action: 'completed',
                timestamp: new Date().toISOString(),
                duration: e.detail.duration
            });
        });
    }

    // Track user journey through the site
    trackUserJourney() {
        const journeyData = {
            entryPoint: window.location.href,
            timestamp: new Date().toISOString(),
            sessionId: this.getSessionId()
        };
        
        this.storeEventData('user_journey', journeyData);
    }

    // Track conversion events
    trackConversions() {
        // Track successful PDF extractions
        document.addEventListener('pdfExtractionSuccess', () => {
            this.storeEventData('conversions', {
                type: 'pdf_extraction_success',
                timestamp: new Date().toISOString()
            });
        });
        
        // Track feedback submissions
        document.addEventListener('feedbackSubmitted', () => {
            this.storeEventData('conversions', {
                type: 'feedback_submitted',
                timestamp: new Date().toISOString()
            });
        });
    }

    // Track user preferences
    trackUserPreferences() {
        // Store user interface preferences
        if (localStorage.getItem('theme')) {
            this.storeEventData('preferences', {
                type: 'theme_preference',
                value: localStorage.getItem('theme'),
                timestamp: new Date().toISOString()
            });
        }
    }

    // Remember user choices
    rememberUserChoices() {
        // This is handled through localStorage in various parts of the application
    }

    // Create user session
    createUserSession() {
        if (!localStorage.getItem('sessionId')) {
            localStorage.setItem('sessionId', this.generateSessionId());
        }
        if (!localStorage.getItem('firstVisit')) {
            localStorage.setItem('firstVisit', new Date().toISOString());
        }
        localStorage.setItem('lastVisit', new Date().toISOString());
    }

    // Track technical information
    trackTechnicalInfo() {
        const techData = {
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            cookiesEnabled: navigator.cookieEnabled,
            onlineStatus: navigator.onLine,
            timestamp: new Date().toISOString()
        };
        
        this.storeEventData('technical_info', techData);
    }

    // Store event data locally
    storeEventData(eventType, data) {
        const eventData = {
            eventType: eventType,
            data: data,
            sessionId: this.getSessionId()
        };
        
        const storedEvents = JSON.parse(localStorage.getItem('userEvents') || '[]');
        storedEvents.push(eventData);
        localStorage.setItem('userEvents', JSON.stringify(storedEvents.slice(-100))); // Keep last 100 events
    }

    // Get session ID
    getSessionId() {
        return localStorage.getItem('sessionId') || this.generateSessionId();
    }

    // Generate session ID
    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Send consent data to analytics
    sendConsentData(action) {
        const consentData = {
            action: action,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
        };
        
        if (localStorage.getItem('analyticsCookies') === 'true') {
            this.storeEventData('consent', consentData);
        }
    }

    // Get user insights and analytics
    getUserInsights() {
        const events = JSON.parse(localStorage.getItem('userEvents') || '[]');
        const feedback = JSON.parse(localStorage.getItem('feedbackHistory') || '[]');
        
        return {
            totalEvents: events.length,
            totalFeedback: feedback.length,
            recentActivity: events.slice(-10),
            preferences: {
                analytics: localStorage.getItem('analyticsCookies') === 'true',
                preferences: localStorage.getItem('preferenceCookies') === 'true'
            }
        };
    }

    // Clear user data (for privacy)
    clearUserData() {
        localStorage.removeItem('userEvents');
        localStorage.removeItem('feedbackHistory');
        localStorage.removeItem('sessionId');
        // Keep consent settings
    }
}

// Initialize cookie manager when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.cookieManager = new CookieManager();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CookieManager;
}