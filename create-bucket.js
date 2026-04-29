import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function main() {
  console.log("Checking buckets...");
  const { data: buckets, error } = await supabase.storage.listBuckets();
  
  if (error) {
    console.error("Error listing buckets:", error);
    process.exit(1);
  }

  const paymentBucket = buckets.find(b => b.name === 'payment');

  if (paymentBucket) {
    console.log("Bucket 'payment' already exists.");
    // Try to update to public if it's not already
    if (!paymentBucket.public) {
      console.log("Updating bucket to public...");
      await supabase.storage.updateBucket('payment', {
        public: true,
        allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      });
      console.log("Bucket 'payment' made public.");
    } else {
      console.log("Bucket is already public.");
    }
  } else {
    console.log("Creating bucket 'payment'...");
    const { data, error: createError } = await supabase.storage.createBucket('payment', {
      public: true,
      allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    });
    
    if (createError) {
      console.error("Error creating bucket:", createError);
      process.exit(1);
    }
    console.log("Bucket 'payment' successfully created and made public.");
  }
}

main();
