// Mobile App Examples - How farmers get custom MSP data

// Example 1: Bajra farmer in Rajasthan
const getBajraMSPInRajasthan = async () => {
  try {
    const response = await fetch(
      'http://localhost:3000/api/marketplace/msp?crop=bajra&state=rajasthan',
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${userToken}`,
          'Content-Type': 'application/json'
        }
      }
    );
    
    const data = await response.json();
    
    if (data.success) {
      console.log(`Found ${data.data.length} bajra MSP records in Rajasthan:`);
      data.data.forEach(record => {
        console.log(`- ${record.cropName}: ₹${record.mspPrice}/${record.unit} at ${record.market}`);
      });
    }
    
    return data.data;
  } catch (error) {
    console.error('Error fetching bajra MSP:', error);
  }
};

// Example 2: All crops in farmer's state
const getAllCropsInMyState = async (farmerState) => {
  const response = await fetch(
    `http://localhost:3000/api/marketplace/msp?state=${farmerState}`,
    {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }
  );
  
  const data = await response.json();
  return data.data; // All crops available in farmer's state
};

// Example 3: Specific crop across all states (price comparison)
const compareCropPricesAcrossStates = async (cropName) => {
  const response = await fetch(
    `http://localhost:3000/api/marketplace/msp?crop=${cropName}`,
    {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }
  );
  
  const data = await response.json();
  
  // Group by state for comparison
  const stateComparison = data.data.reduce((acc, record) => {
    if (!acc[record.state]) {
      acc[record.state] = [];
    }
    acc[record.state].push(record);
    return acc;
  }, {});
  
  return stateComparison;
};

// Example 4: Season-specific crops
const getKharifCrops = async () => {
  const response = await fetch(
    'http://localhost:3000/api/marketplace/msp?season=kharif',
    {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }
  );
  
  const data = await response.json();
  return data.data; // All Kharif crops with MSP
};

// Example 5: Farmer's personalized dashboard
const getFarmerDashboardData = async (farmerProfile) => {
  const { preferredCrops, state, season } = farmerProfile;
  
  const promises = preferredCrops.map(crop => 
    fetch(`http://localhost:3000/api/marketplace/msp?crop=${crop}&state=${state}&season=${season}`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    }).then(res => res.json())
  );
  
  const results = await Promise.all(promises);
  
  return results.map((result, index) => ({
    crop: preferredCrops[index],
    mspData: result.data
  }));
};

// Usage Examples:
// 1. Bajra farmer in Rajasthan checks MSP
getBajraMSPInRajasthan();

// 2. Farmer wants to see all crops in Punjab
getAllCropsInMyState('Punjab');

// 3. Compare wheat prices across different states
compareCropPricesAcrossStates('wheat');

// 4. Check all Kharif season crops
getKharifCrops();

// 5. Personalized farmer dashboard
const farmerProfile = {
  preferredCrops: ['wheat', 'mustard', 'gram'],
  state: 'Haryana',
  season: 'Rabi'
};
getFarmerDashboardData(farmerProfile);