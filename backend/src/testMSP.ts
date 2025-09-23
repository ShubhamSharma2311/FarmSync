import MSPService from './services/mspService';
import 'dotenv/config';

async function testMSPService() {
  console.log('🧪 Testing MSP Service...');
  
  const mspService = MSPService.getInstance();
  
  try {
    console.log('\n📊 Testing getMSPData...');
    const data = await mspService.getMSPData();
    console.log(`✅ Retrieved ${data.length} MSP records`);
    
    if (data.length > 0) {
      console.log('📄 Sample record:', JSON.stringify(data[0], null, 2));
    }
    
    console.log('\n🔍 Testing with filters (wheat)...');
    const wheatData = await mspService.getMSPData('wheat');
    console.log(`✅ Retrieved ${wheatData.length} wheat MSP records`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testMSPService();