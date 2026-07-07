const puppeteer = require('puppeteer');
require('dotenv').config();

class LinkedInAutomation {
  constructor() {
    this.browser = null;
    this.page = null;
  }

  async init() {
    this.browser = await puppeteer.launch({
      headless: false,  // Keep visible for debugging
      args: ['--start-maximized'],
      slowMo: 100  // Slow down to see what's happening
    });
    
    this.page = await this.browser.newPage();
    await this.page.setViewport({ width: 1366, height: 768 });
    console.log('✅ Browser launched');
  }

  async login() {
    try {
      console.log('🔐 Logging into LinkedIn...');
      
      // Go to LinkedIn login page
      await this.page.goto('https://www.linkedin.com/login', {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // Wait a bit for page to fully load
      await this.page.waitForTimeout(2000);

      // Take screenshot for debugging
      await this.page.screenshot({ path: 'debug-login-page.png' });
      console.log('📸 Screenshot saved: debug-login-page.png');

      // Try multiple selectors (LinkedIn changes them sometimes)
      const selectors = [
        '#username',
        'input[name="session_key"]',
        'input[id="username"]',
        'input[type="text"]',
        '.login-form input[type="text"]'
      ];

      let emailInput = null;
      for (const selector of selectors) {
        try {
          emailInput = await this.page.waitForSelector(selector, { 
            timeout: 3000 
          });
          if (emailInput) {
            console.log(`✅ Found email input with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!emailInput) {
        // If still not found, try to find any input field
        console.log('⚠️ Trying to find any input field...');
        const inputs = await this.page.$$('input[type="text"]');
        if (inputs.length > 0) {
          emailInput = inputs[0];
          console.log('✅ Found generic text input');
        } else {
          throw new Error('Could not find email input field');
        }
      }

      // Type email with delay to simulate human typing
      await emailInput.click({ clickCount: 3 });
      await this.page.keyboard.press('Backspace');
      await this.page.type('input[name="session_key"]', process.env.LINKEDIN_EMAIL, {
        delay: 50
      });

      // Find password field
      const passwordSelectors = [
        '#password',
        'input[name="session_password"]',
        'input[type="password"]'
      ];

      let passwordInput = null;
      for (const selector of passwordSelectors) {
        try {
          passwordInput = await this.page.waitForSelector(selector, { 
            timeout: 3000 
          });
          if (passwordInput) {
            console.log(`✅ Found password input with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      if (!passwordInput) {
        const inputs = await this.page.$$('input[type="password"]');
        if (inputs.length > 0) {
          passwordInput = inputs[0];
          console.log('✅ Found generic password input');
        } else {
          throw new Error('Could not find password input field');
        }
      }

      await passwordInput.click({ clickCount: 3 });
      await this.page.keyboard.press('Backspace');
      await this.page.type('input[name="session_password"]', process.env.LINKEDIN_PASSWORD, {
        delay: 50
      });

      // Take screenshot before login attempt
      await this.page.screenshot({ path: 'debug-before-login.png' });
      console.log('📸 Screenshot saved: debug-before-login.png');

      // Try multiple submit methods
      console.log('🔘 Attempting to submit login...');
      
      // Try clicking submit button
      const submitSelectors = [
        'button[type="submit"]',
        '.login-form button',
        'button:contains("Sign in")',
        '[data-litms-control-uid="signin"]'
      ];

      let submitted = false;
      for (const selector of submitSelectors) {
        try {
          const button = await this.page.$(selector);
          if (button) {
            await button.click();
            submitted = true;
            console.log(`✅ Clicked submit with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue;
        }
      }

      // If button not found, try pressing Enter
      if (!submitted) {
        console.log('⚠️ Submit button not found, pressing Enter...');
        await this.page.keyboard.press('Enter');
      }

      // Wait for navigation with longer timeout
      await this.page.waitForNavigation({ 
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      // Check if login was successful
      const currentUrl = this.page.url();
      console.log(`📍 Current URL: ${currentUrl}`);

      // Check if we're on the feed page
      if (currentUrl.includes('feed') || currentUrl.includes('linkedin.com/feed')) {
        console.log('✅ LinkedIn login successful!');
        await this.page.screenshot({ path: 'debug-login-success.png' });
        return true;
      } 
      
      // Check if there's a security challenge
      if (currentUrl.includes('checkpoint') || currentUrl.includes('challenge')) {
        console.log('⚠️ Security challenge detected!');
        console.log('📝 Please complete the challenge manually in the browser...');
        
        // Wait for manual completion
        await this.page.waitForNavigation({ 
          waitUntil: 'networkidle2',
          timeout: 60000 // Wait up to 1 minute
        });
        
        console.log('✅ Challenge completed!');
        return true;
      }
      
      // Check if login failed
      if (currentUrl.includes('login') || currentUrl.includes('authwall')) {
        console.log('❌ Login failed - showing error:');
        const errorMessage = await this.page.evaluate(() => {
          const error = document.querySelector('.alert-error, .error-message');
          return error ? error.innerText : 'Unknown error';
        });
        console.log(`Error message: ${errorMessage}`);
        await this.page.screenshot({ path: 'debug-login-failed.png' });
        return false;
      }

      console.log('✅ Login appears successful');
      await this.page.screenshot({ path: 'debug-login-unknown.png' });
      return true;

    } catch (error) {
      console.error('❌ LinkedIn login failed:', error.message);
      
      // Take screenshot of error state
      try {
        await this.page.screenshot({ path: 'debug-login-error.png' });
        console.log('📸 Error screenshot saved: debug-login-error.png');
      } catch (e) {
        console.log('⚠️ Could not save error screenshot');
      }
      
      return false;
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('🔒 Browser closed');
    }
  }
}

module.exports = LinkedInAutomation;