import MSPService from './services/mspService';
import 'dotenv/config';

async function testEnhancedMSPService() {
  console.log('🧪 === TESTING ENHANCED MSP SERVICE ===\n');
  
  const mspService = MSPService.getInstance();
  
  try {
    // Test 1: Get all MSP data (comprehensive)
    console.log('📊 Test 1: Getting comprehensive MSP data...');
    const allData = await mspService.getMSPData();
    console.log(`✅ Retrieved ${allData.length} total MSP records`);
    
    if (allData.length > 0) {
      console.log('📄 Sample record:', JSON.stringify(allData[0], null, 2));
      console.log(`🌾 Crops found: ${[...new Set(allData.map(d => d.cropName))].slice(0, 10).join(', ')}`);
      console.log(`🗺️ States found: ${[...new Set(allData.map(d => d.state))].slice(0, 5).join(', ')}`);
    }
    
    // Test 2: Get wheat specific data
    console.log('\n📊 Test 2: Getting wheat-specific data...');
    const wheatData = await mspService.getMSPData('wheat');
    console.log(`✅ Retrieved ${wheatData.length} wheat MSP records`);
    
    // Test 3: Get Punjab state data
    console.log('\n📊 Test 3: Getting Punjab state data...');
    const punjabData = await mspService.getMSPData(undefined, 'Punjab');
    console.log(`✅ Retrieved ${punjabData.length} Punjab MSP records`);
    
    // Test 4: Get bulk data
    console.log('\n📊 Test 4: Getting bulk comprehensive data...');
    const bulkData = await mspService.getBulkMSPData();
    console.log(`✅ Retrieved ${bulkData.length} bulk MSP records`);
    
    console.log('\n🎉 === ALL TESTS COMPLETED SUCCESSFULLY ===');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
  
  // Exit process
  process.exit(0);
}

testEnhancedMSPService();