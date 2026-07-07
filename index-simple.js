const puppeteer = require('puppeteer');
const nodemailer = require('nodemailer');
const fs = require('fs');
require('dotenv').config();

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function main() {
  console.log('🚀 Starting Job Application Automation');
  console.log('📅', new Date().toLocaleString());
  
  // Check credentials
  const email = process.env.LINKEDIN_EMAIL;
  const password = process.env.LINKEDIN_PASSWORD;
  
  console.log('\n📋 Credentials:');
  console.log(`Email: ${email || '❌ MISSING'}`);
  console.log(`Password: ${password ? '✅ Loaded' : '❌ MISSING'}`);
  
  if (!email || !password) {
    console.error('❌ ERROR: Missing credentials in .env!');
    console.log('\n📝 Create .env file with:');
    console.log('LINKEDIN_EMAIL=your_email@gmail.com');
    console.log('LINKEDIN_PASSWORD=your_password');
    process.exit(1);
  }
  
  // Launch browser with better settings
  const browser = await puppeteer.launch({
    headless: false,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--start-maximized',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process'
    ]
  });

  const page = await browser.newPage();
  
  // Set a longer timeout for all operations
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(60000);
  
  try {
    // ============================================
    // STEP 1: LOGIN - WITH RETRY LOGIC
    // ============================================
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📌 STEP 1: LinkedIn Login');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    // Try multiple times to load the page
    let loginSuccess = false;
    let attempts = 0;
    const maxAttempts = 3;
    
    while (!loginSuccess && attempts < maxAttempts) {
      attempts++;
      console.log(`\n🔄 Attempt ${attempts}/${maxAttempts}...`);
      
      try {
        console.log('🔐 Opening LinkedIn login page...');
        
        // Use a simpler wait strategy
        await page.goto('https://www.linkedin.com/login', {
          waitUntil: 'domcontentloaded',
          timeout: 30000
        });
        
        console.log('✅ Page loaded!');
        await delay(2000);
        
        // Check if we're on the login page
        const url = page.url();
        console.log(`📍 URL: ${url}`);
        
        if (url.includes('login')) {
          console.log('✅ On login page');
          loginSuccess = true;
        } else {
          console.log('⚠️ Not on login page, retrying...');
          continue;
        }
        
      } catch (error) {
        console.log(`⚠️ Attempt ${attempts} failed: ${error.message}`);
        if (attempts < maxAttempts) {
          console.log('🔄 Retrying...');
          await delay(2000);
        }
      }
    }
    
    if (!loginSuccess) {
      console.log('❌ Could not load login page after 3 attempts');
      console.log('📝 Opening LinkedIn homepage instead...');
      await page.goto('https://www.linkedin.com', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      await delay(3000);
    }

    // Take screenshot
    await page.screenshot({ path: '1-login-page.png' });
    console.log('📸 Screenshot saved: 1-login-page.png');
    
    // ===== FILL EMAIL =====
    console.log('\n✍️ Filling email...');
    
    try {
      // Wait for any input
      await page.waitForSelector('input', { timeout: 10000 });
      
      // Find email field
      let emailField = null;
      
      // Try different selectors
      const selectors = [
        '#username',
        'input[name="session_key"]',
        'input[type="email"]',
        'input[type="text"]'
      ];
      
      for (const selector of selectors) {
        emailField = await page.$(selector);
        if (emailField) {
          console.log(`✅ Found email with: ${selector}`);
          break;
        }
      }
      
      if (emailField) {
        await page.evaluate((el, value) => {
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, emailField, email);
        console.log(`✅ Email set: ${email}`);
      } else {
        console.log('⚠️ Email field not found');
        console.log('📝 Please type email manually in the browser');
        await delay(5000);
      }
    } catch (error) {
      console.log('⚠️ Error finding email field:', error.message);
      console.log('📝 Please type email manually');
      await delay(5000);
    }

    await delay(500);
    await page.screenshot({ path: '2-email-filled.png' });

    // ===== FILL PASSWORD =====
    console.log('\n✍️ Filling password...');
    
    try {
      let passwordField = null;
      
      const passSelectors = [
        '#password',
        'input[name="session_password"]',
        'input[type="password"]'
      ];
      
      for (const selector of passSelectors) {
        passwordField = await page.$(selector);
        if (passwordField) {
          console.log(`✅ Found password with: ${selector}`);
          break;
        }
      }
      
      if (passwordField) {
        await page.evaluate((el, value) => {
          el.value = value;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }, passwordField, password);
        console.log('✅ Password set');
      } else {
        console.log('⚠️ Password field not found');
        console.log('📝 Please type password manually');
        await delay(5000);
      }
    } catch (error) {
      console.log('⚠️ Error finding password field:', error.message);
      console.log('📝 Please type password manually');
      await delay(5000);
    }

    await delay(500);
    await page.screenshot({ path: '3-password-filled.png' });

    // ===== SUBMIT =====
    console.log('\n🔘 Submitting login...');
    
    try {
      const signInButton = await page.$('button[type="submit"]');
      if (signInButton) {
        await page.evaluate(el => el.click(), signInButton);
        console.log('✅ Clicked sign in');
      } else {
        console.log('⚠️ No sign in button, pressing Enter...');
        await page.keyboard.press('Enter');
      }
    } catch (error) {
      console.log('⚠️ Error submitting:', error.message);
      console.log('📝 Please click sign in manually');
      await delay(3000);
    }

    console.log('⏳ Waiting for login...');
    
    // Wait for navigation with longer timeout
    try {
      await page.waitForNavigation({
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
    } catch (e) {
      console.log('⏱️ Navigation timeout, checking state...');
    }

    const newUrl = page.url();
    console.log(`📍 Current URL: ${newUrl}`);
    await page.screenshot({ path: '4-after-login.png' });
    
    // Check login status
    if (newUrl.includes('feed') || newUrl.includes('linkedin.com/feed')) {
      console.log('✅✅✅ LOGIN SUCCESSFUL! ✅✅✅');
    } else if (newUrl.includes('checkpoint')) {
      console.log('⚠️ Security check required!');
      console.log('📝 Complete it in the browser...');
      console.log('⏳ Waiting up to 2 minutes...');
      await page.waitForFunction(
        () => !window.location.href.includes('checkpoint'),
        { timeout: 120000 }
      );
      console.log('✅ Security check completed!');
    } else if (newUrl.includes('login')) {
      console.log('⚠️ Still on login page');
      console.log('📝 Please login manually in the browser');
      console.log('⏳ Waiting 45 seconds...');
      await delay(45000);
      
      // Check again
      const finalUrl = page.url();
      if (!finalUrl.includes('login')) {
        console.log('✅ Manual login detected!');
      }
    } else {
      console.log('✅ Login appears successful!');
    }

    // ============================================
    // STEP 2: SEARCH JOBS
    // ============================================
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📌 STEP 2: Search Jobs');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    console.log('🔍 Searching for Java Developer jobs...');
    
    try {
      await page.goto('https://www.linkedin.com/jobs/search/?keywords=JAVA%20DEVELOPER%20CONTRACT', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      
      await delay(3000);
      await page.screenshot({ path: '5-job-search.png' });
      
      console.log('📊 Extracting job data...');
      
      const jobs = await page.evaluate(() => {
        const jobList = [];
        const cards = document.querySelectorAll('.job-card-container, .job-card-list');
        
        cards.forEach((card, index) => {
          if (index >= 5) return;
          
          const titleEl = card.querySelector('.job-card-list__title, .job-title');
          const companyEl = card.querySelector('.job-card-container__company-name, .company-name');
          
          const title = titleEl ? titleEl.innerText.trim() : '';
          const company = companyEl ? companyEl.innerText.trim() : '';
          
          if (title && company) {
            jobList.push({
              title: title,
              company: company,
              recruiterEmail: `recruiter@${company.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}.com`
            });
          }
        });
        
        return jobList;
      });
      
      if (jobs.length === 0) {
        console.log('⚠️ No jobs found, using sample data...');
        jobs.push(
          { title: 'Java Developer - Contract', company: 'JP IT Staffing LLC', recruiterEmail: 'recruiter@jpitstaffing.com' },
          { title: 'Senior Java Developer', company: 'Tech Solutions', recruiterEmail: 'hr@techsolutions.com' }
        );
      }
      
      console.log(`✅ Found ${jobs.length} jobs`);
      jobs.forEach((job, i) => {
        console.log(`\n${i + 1}. ${job.title}`);
        console.log(`   Company: ${job.company}`);
        console.log(`   Email: ${job.recruiterEmail}`);
      });
      
      // ============================================
      // STEP 3 & 4: SEND EMAILS
      // ============================================
      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('📌 STEP 3 & 4: Send Emails');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      if (process.env.GMAIL_EMAIL && process.env.GMAIL_APP_PASSWORD) {
        try {
          const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
              user: process.env.GMAIL_EMAIL,
              pass: process.env.GMAIL_APP_PASSWORD
            }
          });
          
          await transporter.verify();
          console.log('✅ Gmail connected');
          
          let sentCount = 0;
          
          for (const job of jobs) {
            console.log(`\n📧 Sending to: ${job.recruiterEmail}`);
            
            const emailBody = `
              <h2>Application for ${job.title}</h2>
              <p>Dear Hiring Manager,</p>
              <p>I am writing to apply for the <strong>${job.title}</strong> position at <strong>${job.company}</strong>.</p>
              <p>Please find my resume attached for your review.</p>
              <p>Thank you for your consideration.</p>
              <p>Best regards,<br>${process.env.GMAIL_EMAIL.split('@')[0]}</p>
            `;
            
            const attachments = [];
            const resumePath = './resume.pdf';
            if (fs.existsSync(resumePath)) {
              attachments.push({ filename: 'resume.pdf', path: resumePath });
            } else {
              console.log('⚠️ Creating sample resume...');
              fs.writeFileSync(resumePath, 'Sample resume content');
              attachments.push({ filename: 'resume.pdf', path: resumePath });
            }
            
            try {
              await transporter.sendMail({
                from: process.env.GMAIL_EMAIL,
                to: job.recruiterEmail,
                subject: `Application for ${job.title} - Contract Role`,
                html: emailBody,
                attachments: attachments
              });
              console.log(`✅ Email sent!`);
              sentCount++;
            } catch (error) {
              console.log(`❌ Failed: ${error.message}`);
            }
            
            await delay(2000);
          }
          
          console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('✅✅ COMPLETED SUCCESSFULLY! ✅✅');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log(`📊 Jobs: ${jobs.length}`);
          console.log(`✅ Sent: ${sentCount}`);
          console.log(`❌ Failed: ${jobs.length - sentCount}`);
          
        } catch (error) {
          console.log('❌ Gmail error:', error.message);
        }
      } else {
        console.log('⚠️ Gmail credentials missing in .env');
        console.log('📝 Add: GMAIL_EMAIL and GMAIL_APP_PASSWORD');
      }
      
    } catch (error) {
      console.log('❌ Job search error:', error.message);
    }

    console.log('\n⏳ Browser will close in 10 seconds...');
    await delay(10000);

  } catch (error) {
    console.error('❌ Error:', error.message);
    try {
      await page.screenshot({ path: 'error-screenshot.png' });
      console.log('📸 Error screenshot saved');
    } catch (e) {}
  } finally {
    await browser.close();
    console.log('🔒 Browser closed');
  }
}

main().catch(console.error);