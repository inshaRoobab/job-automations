const puppeteer = require('puppeteer');

async function testConnection() {
  console.log('🌐 Testing connection to LinkedIn...');
  
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  try {
    // Test 1: Go to LinkedIn
    console.log('📡 Attempting to load LinkedIn...');
    await page.goto('https://www.linkedin.com', {
      waitUntil: 'domcontentloaded',
      timeout: 10000
    });
    
    console.log('✅ LinkedIn loaded successfully!');
    console.log(`📄 Page Title: ${await page.title()}`);
    console.log(`📍 URL: ${page.url()}`);
    
    // Test 2: Check for login link
    const loginLink = await page.$('a[href*="login"]');
    if (loginLink) {
      console.log('✅ Login link found');
      await loginLink.click();
      
      // FIXED: Use page.waitForNavigation instead of waitForTimeout
      await page.waitForNavigation({ waitUntil: 'networkidle2' });
      console.log(`📍 Login page URL: ${page.url()}`);
    }
    
    // Test 3: Take screenshot
    await page.screenshot({ path: 'test-connection.png' });
    console.log('📸 Screenshot saved: test-connection.png');
    
    console.log('\n✅ All tests passed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n💡 Possible issues:');
    console.log('1. Check internet connection');
    console.log('2. LinkedIn may be blocked in your region');
    console.log('3. Try using a VPN');
    console.log('4. Check if LinkedIn is accessible in browser');
  }
  
  console.log('\n⏳ Browser will close in 5 seconds...');
  
  // FIXED: Use setTimeout instead of page.waitForTimeout
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  await browser.close();
}

testConnection().catch(console.error);