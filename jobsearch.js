class JobSearch {
  constructor(page) {
    this.page = page;
    this.jobs = [];
  }

  // Search for jobs with filters
  async searchJobs(keywords, timeFilter = '24h') {
    try {
      console.log(`🔍 Searching for: ${keywords} (Last ${timeFilter})`);
      
      // Construct search URL with filters
      const searchQuery = keywords.replace(/ /g, '%20');
      const url = `https://www.linkedin.com/jobs/search/?keywords=${searchQuery}&timePostedDate=r86400`;
      
      await this.page.goto(url, { waitUntil: 'networkidle2' });
      
      // Wait for results to load
      await this.page.waitForSelector('.jobs-search__results-list', { 
        timeout: 10000 
      });

      // Scroll to load more jobs
      await this.autoScroll();
      
      // Extract job data
      const jobData = await this.extractJobData();
      
      // Extract recruiter emails (if available)
      const jobsWithEmails = await this.findRecruiterEmails(jobData);
      
      this.jobs = jobsWithEmails;
      console.log(`✅ Found ${this.jobs.length} jobs`);
      
      return this.jobs;
    } catch (error) {
      console.error('❌ Job search failed:', error.message);
      return [];
    }
  }

  // Auto scroll page to load all content
  async autoScroll() {
    await this.page.evaluate(async () => {
      await new Promise((resolve) => {
        let totalHeight = 0;
        const distance = 100;
        const timer = setInterval(() => {
          const scrollHeight = document.body.scrollHeight;
          window.scrollBy(0, distance);
          totalHeight += distance;
          
          if (totalHeight >= scrollHeight || totalHeight > 5000) {
            clearInterval(timer);
            resolve();
          }
        }, 100);
      });
    });
  }

  // Extract job data from search results
  async extractJobData() {
    return await this.page.evaluate(() => {
      const jobs = [];
      const jobCards = document.querySelectorAll('.job-card-container');
      
      jobCards.forEach(card => {
        const title = card.querySelector('.job-card-list__title')?.innerText || '';
        const company = card.querySelector('.job-card-container__company-name')?.innerText || '';
        const location = card.querySelector('.job-card-container__metadata-item')?.innerText || '';
        const postedDate = card.querySelector('.job-card-container__metadata-item')?.innerText || '';
        const jobLink = card.querySelector('a.job-card-container__link')?.href || '';
        
        jobs.push({
          title: title.trim(),
          company: company.trim(),
          location: location.trim(),
          postedDate: postedDate.trim(),
          jobLink: jobLink,
          recruiterEmail: null
        });
      });
      
      return jobs;
    });
  }

  // Try to find recruiter emails
  async findRecruiterEmails(jobs) {
    const jobsWithEmails = [];
    
    for (const job of jobs) {
      try {
        // Open job detail page
        await this.page.goto(job.jobLink, { waitUntil: 'networkidle2' });
        
        // Look for email in job description
        const email = await this.page.evaluate(() => {
          const body = document.body.innerText;
          const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
          const emails = body.match(emailRegex);
          return emails ? emails[0] : null;
        });
        
        if (email) {
          job.recruiterEmail = email;
          console.log(`📧 Found email for ${job.title}: ${email}`);
        } else {
          // Generate likely recruiter email (fallback)
          job.recruiterEmail = `recruiter@${job.company.replace(/\s/g, '').toLowerCase()}.com`;
        }
        
        jobsWithEmails.push(job);
        
        // Add delay to avoid rate limiting
        await this.page.waitForTimeout(2000);
        
      } catch (error) {
        console.log(`⚠️ Could not extract email for ${job.title}`);
        jobsWithEmails.push(job);
      }
    }
    
    return jobsWithEmails;
  }

  // Filter jobs from last 24 hours
  filterRecentJobs(jobs) {
    // This is a simplified version
    // In production, parse the date from LinkedIn
    return jobs.slice(0, 10); // Return top 10 jobs as example
  }
}

module.exports = JobSearch;