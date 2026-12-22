/* Site owner settings. Leave a value empty and that channel is NOT shown (nothing is invented).
   lineUrl   : e.g. 'https://line.me/R/ti/p/@yourid'
   email     : e.g. 'support@yourdomain.com'
   autoOpenApp : true = visitors who already have Kloze data in this browser go straight to /app/ */
window.KLOZE_SITE={lineUrl:'',email:'',autoOpenApp:false};

/* Cloud account / database (Supabase). Leave EMPTY until the project exists.
   url     : your project URL, e.g. 'https://abcdefghijklmnop.supabase.co'
   anonKey : the PUBLIC anon / publishable key only (Project Settings → API). NEVER paste a service_role / secret key here:
             this file is public, and Kloze refuses to start the cloud features if it detects one. */
window.KLOZE_CLOUD={url:'https://rszqlktvrbzgxterwgty.supabase.co',anonKey:'sb_publishable_8py_YY5utfNOVwEhwpyrJA_JuoNKREM'}; /* kloze-staging (test project). Public publishable key only. */
