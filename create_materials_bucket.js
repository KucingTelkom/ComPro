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

  const materialsBucket = buckets.find(b => b.name === 'materials');

  if (materialsBucket) {
    console.log("Bucket 'materials' already exists.");
    if (!materialsBucket.public) {
      console.log("Updating bucket to public...");
      await supabase.storage.updateBucket('materials', {
        public: true,
        allowedMimeTypes: ['application/pdf'],
      });
      console.log("Bucket 'materials' made public.");
    } else {
      console.log("Bucket is already public.");
    }
  } else {
    console.log("Creating bucket 'materials'...");
    const { data, error: createError } = await supabase.storage.createBucket('materials', {
      public: true,
      allowedMimeTypes: ['application/pdf'],
    });
    
    if (createError) {
      console.error("Error creating bucket:", createError);
      process.exit(1);
    }
    console.log("Bucket 'materials' successfully created and made public.");
  }
}

main();
