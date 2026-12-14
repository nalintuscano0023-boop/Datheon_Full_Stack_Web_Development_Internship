/**
 * Portfolio Configuration
 * -----------------------
 * Central data file for Nalin Tuscano's Developer Portfolio.
 */

const PORTFOLIO_CONFIG = {
  profile: {
    name: "Nalin Tuscano",
    initials: "NT",
    role: "Frontend Web Developer",
    education: "B.Tech Information Technology",
    college: "St. Francis Institute of Technology, Mumbai",
    // Profile photograph path
    photoUrl: "./headshot.png",
    heroIntro:
      "B.Tech Information Technology student at St. Francis Institute of Technology, Mumbai, passionate about web development, software engineering, and AI.",
    aboutSummary: [
      "I am a B.Tech Information Technology student at St. Francis Institute of Technology, Mumbai, with a strong interest in frontend web development, programming, and building useful software projects.",
      "I focus on writing clean, responsive, and accessible code using core web technologies while continuously strengthening my fundamentals in software engineering and AI.",
    ],
  },

  /**
   * Resume Configuration
   */
  resume: {
    url: "./resume.pdf",
    fileName: "Nalin_Tuscano_Resume.pdf",
  },

  /**
   * Contact & Social Links
   */
  contact: {
    email: "nalintuscano018@gmail.com",
    github: "https://github.com/nalintuscano0023-boop",
    linkedin: "https://www.linkedin.com/in/nalintuscano18/",
  },

  /**
   * Technical Skills
   */
  skills: [
    "HTML",
    "CSS",
    "JavaScript",
    "Python",
    "C",
    "C++",
    "SQL",
    "Git",
    "GitHub",
  ],

  /**
   * Projects
   */
  projects: [
    {
      id: "spacepulse",
      title: "SpacePulse",
      description:
        "An interactive space intelligence platform that presents space and Earth data through engaging visualizations and environmental insights.",
      technologies: ["HTML", "CSS", "JavaScript", "React", "Three.js"],
      githubUrl: "https://github.com/nalintuscano0023-boop/SpacePulse",
    },
    {
      id: "safarsathi-2",
      title: "SafarSathi 2.0",
      description:
        "A Mumbai-focused public transportation application designed to make bus and local travel information easier to access.",
      technologies: ["Python", "HTML", "CSS", "JavaScript"],
      githubUrl: "https://github.com/nalintuscano0023-boop/SafarSathi-2.0",
    },
    {
      id: "finintel-paypal-ai-hackathon",
      title: "FinIntel – PayPal AI Hackathon",
      description:
        "An AI-powered financial intelligence project designed to help users analyze financial information through specialized AI agents and an interactive dashboard.",
      technologies: ["React", "JavaScript", "CSS", "AI integration"],
      githubUrl: "https://github.com/Codenama-007/paypalai-hackathon",
    },
  ],
};
