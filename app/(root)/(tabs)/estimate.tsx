import icons from "@/constants/icons";
import { Picker } from "@react-native-picker/picker";
import { useState } from "react";
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const APPLIANCES = [
  { name: "LED Lights", watts: 9 },
  { name: "Fluorescent Lights", watts: 40 },
  { name: "Ceiling Fan", watts: 75 },
  { name: "Air Conditioner 1HP", watts: 746 },
  { name: "Air Conditioner 1.5HP", watts: 1119 },
  { name: "Refrigerator", watts: 150 },
  { name: "Washing Machine", watts: 500 },
  { name: "TV 32in", watts: 60 },
  { name: "TV 55in", watts: 150 },
  { name: "Rice Cooker", watts: 700 },
  { name: "Microwave", watts: 1000 },
  { name: "Desktop PC", watts: 300 },
];

const WHATSAPP_NUMBER = "639361236284";

const formatPeso = (value: number) =>
  `₱${Math.round(value).toLocaleString("en-PH")}`;

const getCostRange = (estimatedCost: number) => ({
  min: estimatedCost * 0.9,
  max: estimatedCost * 1.1,
});

const getDeyeRecommendation = (loadWatts: number) => {
  const loadKw = loadWatts / 1000;

  if (loadKw <= 4.8) {
    return {
      inverter: "6 kW Deye Hybrid Inverter",
      capacity: "6 kW",
      status: "Suitable based on estimated load",
      color: "green",
    };
  }

  if (loadKw <= 6.4) {
    return {
      inverter: "8 kW Deye Hybrid Inverter",
      capacity: "8 kW",
      status: "Suitable based on estimated load",
      color: "green",
    };
  }

  if (loadKw <= 9.6) {
    return {
      inverter: "12 kW Deye Hybrid Inverter",
      capacity: "12 kW",
      status: "Suitable based on estimated load",
      color: "green",
    };
  }

  return {
    inverter: "Requires further assessment",
    capacity: "Above 12 kW",
    status: "Your load exceeds the available options",
    color: "red",
  };
};

const Explore = () => {
  const [bill, setBill] = useState("");
  const [rPKwH, setrPKwH] = useState("");
  const [applianceList, setApplianceList] = useState<any[]>([]);
  const [selectedAppliance, setSelectedAppliance] = useState("");
  const [results, setResults] = useState<any | null>(null);
  const [customApplianceName, setCustomApplianceName] = useState("");
  const [customApplianceWatts, setCustomApplianceWatts] = useState("");

  const handleAddCustomAppliance = () => {
    const name = customApplianceName.trim();
    const watts = parseFloat(customApplianceWatts);

    if (!name) {
      Alert.alert("Missing Name", "Please enter the appliance name.");
      return;
    }

    if (!Number.isFinite(watts) || watts <= 0) {
      Alert.alert(
        "Invalid Wattage",
        "Please enter a valid power consumption in watts.",
      );
      return;
    }

    handleAddAppliance({
      name,
      watts,
    });

    setCustomApplianceName("");
    setCustomApplianceWatts("");
  };

  const handleAddAppliance = (appliance: any) => {
    setApplianceList((previous) => [
      ...previous,
      { ...appliance, quantity: 1, hours: 1 },
    ]);
    setResults(null);
  };

  const updateAppliance = (index: number, field: string, value: string) => {
    const updated = [...applianceList];
    const number = parseFloat(value);

    updated[index][field] = Number.isFinite(number) ? Math.max(0, number) : 0;

    setApplianceList(updated);
    setResults(null);
  };

  const deleteAppliance = (index: number) => {
    setApplianceList((previous) => previous.filter((_, i) => i !== index));
    setResults(null);
  };

  const calculateDailyConsumption = (watts: number, qty: number, hrs: number) =>
    (watts * qty * hrs) / 1000;

  const handleCalculate = () => {
    const monthlyBill = parseFloat(bill) || 0;
    const rate = parseFloat(rPKwH) || 0;

    if (monthlyBill <= 0 || rate <= 0) {
      Alert.alert(
        "Missing Information",
        "Please enter your monthly electricity bill and power rate.",
      );
      return;
    }

    if (
      applianceList.some(
        (item) => item.quantity <= 0 || item.hours < 0 || item.hours > 24,
      )
    ) {
      Alert.alert(
        "Invalid Appliance Details",
        "Please enter a valid quantity and hours per day (0–24).",
      );
      return;
    }

    const monthlyKwh = monthlyBill / rate;
    const dailyKwhFromBill = monthlyKwh / 30;

    const totalKwhFromAppliances = applianceList.reduce(
      (total, item) =>
        total +
        calculateDailyConsumption(item.watts, item.quantity, item.hours),
      0,
    );

    const totalKwh = Math.max(dailyKwhFromBill, totalKwhFromAppliances);

    // All selected appliances are assumed to run simultaneously.
    const simultaneousLoadWatts = applianceList.reduce(
      (total, item) => total + item.watts * item.quantity,
      0,
    );

    const annualKwh = totalKwh * 365;

    const halfEstimatedCost = totalKwh * 18850;
    const fullEstimatedCost = totalKwh * 24750;

    const halfCostRange = getCostRange(halfEstimatedCost);
    const fullCostRange = getCostRange(fullEstimatedCost);

    const inverter = getDeyeRecommendation(simultaneousLoadWatts);

    const halfSystem = {
      costMin: halfCostRange.min,
      costMax: halfCostRange.max,
      savings: annualKwh * rate * 0.5,
      panels: Math.max(1, Math.ceil(totalKwh / 1.4 / 2)),
      inverter: inverter.inverter,
    };

    const fullSystem = {
      costMin: fullCostRange.min,
      costMax: fullCostRange.max,
      savings: annualKwh * rate,
      panels: Math.max(1, Math.ceil(totalKwh / 1.4)),
      inverter: inverter.inverter,
    };

    setResults({
      totalKwh,
      dailyKwhFromBill,
      totalKwhFromAppliances,
      simultaneousLoadWatts,
      annualKwh,
      inverter,
      halfSystem,
      fullSystem,
    });
  };

  const getInquiryMessage = () => {
    if (!results) {
      return "Hello SOLWER! I would like to inquire about your solar solutions.";
    }

    return `Hello SOLWER! I would like to request a quotation for my solar system.

My Solar Estimate:
Daily Consumption: ${results.totalKwh.toFixed(2)} kWh/day
Simultaneous Load: ${(results.simultaneousLoadWatts / 1000).toFixed(2)} kW
Recommended Inverter: ${results.inverter.inverter}

Half Capacity Estimated Cost: ${formatPeso(results.halfSystem.costMin)} - ${formatPeso(results.halfSystem.costMax)}
Full Capacity Estimated Cost: ${formatPeso(results.fullSystem.costMin)} - ${formatPeso(results.fullSystem.costMax)}

Please assist me with a detailed quotation. Thank you!`;
  };

  const handleWhatsApp = async () => {
    const message = getInquiryMessage();
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open WhatsApp.");
    }
  };

  const handleMessenger = async () => {
    const url = "https://www.facebook.com/share/1Ja3UMdtpv/";

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open Facebook Messenger.");
    }
  };

  const maxGraphValue = results
    ? Math.max(results.dailyKwhFromBill, results.totalKwhFromAppliances, 0.1)
    : 1;

  const renderGraphBar = (label: string, value: number, color: string) => (
    <View className="mt-4">
      <View className="flex-row justify-between mb-2">
        <Text className="text-gray-700 font-rubik-medium">{label}</Text>
        <Text className="font-rubik-bold text-gray-900">
          {value.toFixed(2)} kWh
        </Text>
      </View>

      <View className="h-4 bg-gray-200 rounded-full overflow-hidden">
        <View
          style={{
            width: `${Math.min(100, (value / maxGraphValue) * 100)}%`,
          }}
          className={`h-full ${color} rounded-full`}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-gray-100">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 120,
          paddingHorizontal: 20,
        }}
      >
        {/* Header */}
        <View className="items-center mt-6">
          <View className="bg-blue-500 rounded-3xl p-5">
            <Image source={icons.sun} className="w-10 h-10" />
          </View>

          <Text className="text-2xl font-rubik-bold mt-4 text-gray-900">
            Solar Savings Calculator
          </Text>

          <Text className="text-sm font-rubik text-gray-500 text-center mt-2">
            Discover your potential solar savings and recommended system.
          </Text>
        </View>

        {/* Input Card */}
        <View className="bg-white mt-8 p-5 rounded-3xl">
          <Text className="text-xl font-rubik-bold text-gray-900">
            Electricity Information
          </Text>

          <Text className="text-sm text-gray-500 mt-1">
            Enter the details from your electricity bill.
          </Text>

          <Text className="font-rubik-bold mt-5">
            Monthly Electricity Bill (₱)
          </Text>

          <TextInput
            value={bill}
            onChangeText={(value) => {
              setBill(value);
              setResults(null);
            }}
            keyboardType="decimal-pad"
            placeholder="e.g. 5000"
            className="border border-gray-300 py-4 px-4 rounded-xl mt-2"
          />

          <Text className="font-rubik-bold mt-5">Power Rate per kWh (₱)</Text>

          <TextInput
            value={rPKwH}
            onChangeText={(value) => {
              setrPKwH(value);
              setResults(null);
            }}
            keyboardType="decimal-pad"
            placeholder="e.g. 12.50"
            className="border border-gray-300 py-4 px-4 rounded-xl mt-2"
          />

          {/* Appliances */}
          <Text className="text-lg font-rubik-bold mt-7">Your Appliances</Text>

          <Text className="text-sm text-gray-500 mt-1">
            Add the appliances you use at home.
          </Text>

          <View className="border border-gray-300 rounded-xl mt-3 overflow-hidden">
            <Picker
              selectedValue={selectedAppliance}
              onValueChange={(value) => {
                setSelectedAppliance(value);

                const appliance = APPLIANCES.find(
                  (item) => item.name === value,
                );

                if (appliance) {
                  handleAddAppliance(appliance);
                  setSelectedAppliance("");
                }
              }}
            >
              <Picker.Item label="Choose an appliance" value="" />

              {APPLIANCES.map((item, index) => (
                <Picker.Item
                  key={index}
                  label={`${item.name} (${item.watts}W)`}
                  value={item.name}
                />
              ))}
            </Picker>
          </View>

          {applianceList.map((item, index) => (
            <View
              key={index}
              className="mt-4 p-4 rounded-2xl bg-gray-50 border border-gray-200"
            >
              <View className="flex-row justify-between items-center">
                <View className="flex-1 mr-2">
                  <Text className="font-rubik-bold text-gray-900">
                    {item.name}
                  </Text>
                  <Text className="text-xs text-gray-500 mt-1">
                    {item.watts} watts per unit
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => deleteAppliance(index)}
                  className="bg-red-100 px-3 py-2 rounded-lg"
                >
                  <Text className="text-red-600 font-rubik-medium">Remove</Text>
                </TouchableOpacity>
              </View>

              <View className="flex-row mt-4">
                <View className="flex-1 mr-3">
                  <Text className="text-xs font-rubik-medium text-gray-600">
                    Quantity
                  </Text>
                  <TextInput
                    keyboardType="numeric"
                    value={item.quantity.toString()}
                    onChangeText={(value) =>
                      updateAppliance(index, "quantity", value)
                    }
                    className="border border-gray-300 bg-white p-3 rounded-xl mt-2"
                  />
                </View>

                <View className="flex-1">
                  <Text className="text-xs font-rubik-medium text-gray-600">
                    Hours per day
                  </Text>
                  <TextInput
                    keyboardType="decimal-pad"
                    value={item.hours.toString()}
                    onChangeText={(value) =>
                      updateAppliance(index, "hours", value)
                    }
                    className="border border-gray-300 bg-white p-3 rounded-xl mt-2"
                  />
                </View>
              </View>

              <Text className="text-sm text-blue-700 font-rubik-medium mt-3">
                Daily usage:{" "}
                {calculateDailyConsumption(
                  item.watts,
                  item.quantity,
                  item.hours,
                ).toFixed(2)}{" "}
                kWh
              </Text>
            </View>
          ))}

          {/* Add Custom Appliance */}
          <View className="mt-5 p-4 bg-blue-50 rounded-2xl border border-blue-200">
            <Text className="font-rubik-bold text-gray-900 text-base">
              Add Custom Appliance
            </Text>

            <Text className="text-xs text-gray-500 mt-1">
              Can't find your appliance? Add it manually.
            </Text>

            <Text className="font-rubik-medium text-sm mt-4">
              Appliance Name
            </Text>

            <TextInput
              value={customApplianceName}
              onChangeText={setCustomApplianceName}
              placeholder="e.g. Water Pump"
              className="border border-gray-300 bg-white py-3 px-4 rounded-xl mt-2"
            />

            <Text className="font-rubik-medium text-sm mt-4">
              Power Consumption (Watts)
            </Text>

            <TextInput
              value={customApplianceWatts}
              onChangeText={setCustomApplianceWatts}
              keyboardType="decimal-pad"
              placeholder="e.g. 750"
              className="border border-gray-300 bg-white py-3 px-4 rounded-xl mt-2"
            />

            <TouchableOpacity
              onPress={handleAddCustomAppliance}
              className="bg-blue-600 p-4 rounded-xl mt-4"
              activeOpacity={0.85}
            >
              <Text className="text-white text-center font-rubik-bold">
                + Add Custom Appliance
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleCalculate}
            className="bg-blue-600 p-4 rounded-2xl mt-7"
            activeOpacity={0.85}
          >
            <Text className="text-center text-white font-rubik-bold text-base">
              Calculate My Solar Estimate
            </Text>
          </TouchableOpacity>
        </View>

        {/* Results */}
        {results && (
          <View className="mt-7">
            {/* Daily Consumption */}
            <View className="bg-blue-600 rounded-3xl p-6">
              <Text className="text-blue-100 font-rubik-medium">
                Estimated Daily Consumption
              </Text>

              <Text className="text-white text-4xl font-rubik-bold mt-2">
                {results.totalKwh.toFixed(2)}
              </Text>

              <Text className="text-blue-100 mt-1">kWh per day</Text>

              <View className="mt-5 border-t border-blue-400 pt-4">
                <Text className="text-blue-100 text-sm">
                  Estimated Annual Consumption
                </Text>
                <Text className="text-white text-xl font-rubik-bold mt-1">
                  {results.annualKwh.toFixed(0)} kWh
                </Text>
              </View>
            </View>

            {/* Graph */}
            <View className="bg-white rounded-3xl p-5 mt-5">
              <Text className="text-lg font-rubik-bold text-gray-900">
                Energy Consumption Overview
              </Text>

              <Text className="text-sm text-gray-500 mt-1">
                Compare your bill-based usage with your appliance estimate.
              </Text>

              {renderGraphBar(
                "Electricity bill",
                results.dailyKwhFromBill,
                "bg-blue-500",
              )}

              {renderGraphBar(
                "Appliance estimate",
                results.totalKwhFromAppliances,
                "bg-orange-400",
              )}

              <View className="bg-gray-50 p-3 rounded-xl mt-5">
                <Text className="text-xs text-gray-500">
                  The calculator uses the higher of these two daily consumption
                  estimates.
                </Text>
              </View>
            </View>

            {/* Inverter Recommendation */}
            <View className="bg-white rounded-3xl p-5 mt-5 border border-green-200">
              <View className="flex-row justify-between items-center">
                <Text className="text-lg font-rubik-bold text-gray-900">
                  Deye Inverter Recommendation
                </Text>
                <View className="bg-green-100 px-3 py-1 rounded-full">
                  <Text className="text-green-700 text-xs font-rubik-bold">
                    SMART SIZING
                  </Text>
                </View>
              </View>

              <Text className="text-sm text-gray-500 mt-2">
                Based on all selected appliances operating simultaneously.
              </Text>

              <View className="bg-green-50 rounded-2xl p-4 mt-4">
                <Text className="text-sm text-gray-600">
                  Estimated simultaneous load
                </Text>

                <Text className="text-3xl font-rubik-bold text-gray-900 mt-1">
                  {(results.simultaneousLoadWatts / 1000).toFixed(2)} kW
                </Text>

                <Text className="text-green-700 font-rubik-bold mt-3">
                  {results.inverter.inverter}
                </Text>

                <Text className="text-xs text-gray-500 mt-2">
                  {results.inverter.status}
                </Text>
              </View>

              <Text className="text-xs text-gray-500 mt-4 leading-5">
                Preliminary estimate using an 80% loading target. Final inverter
                selection must be checked against the exact Deye model
                specifications, phase, battery voltage, power factor, motor
                starting surge, and installation requirements.
              </Text>
            </View>

            {/* System Options */}
            <Text className="text-xl font-rubik-bold text-gray-900 mt-7">
              Choose Your Solar System
            </Text>

            <Text className="text-sm text-gray-500 mt-1">
              Indicative price ranges. Final pricing depends on site assessment
              and equipment selection.
            </Text>

            {/* Half Capacity */}
            <View className="bg-white rounded-3xl p-5 mt-4 border border-orange-200">
              <View className="flex-row justify-between items-center">
                <Text className="text-lg font-rubik-bold text-gray-900">
                  Half Capacity System
                </Text>

                <View className="bg-orange-100 px-3 py-1 rounded-full">
                  <Text className="text-orange-700 text-xs font-rubik-bold">
                    STARTER OPTION
                  </Text>
                </View>
              </View>

              <Text className="text-sm text-gray-500 mt-3">
                Estimated system cost
              </Text>

              <Text className="text-2xl font-rubik-bold text-gray-900 mt-1">
                {formatPeso(results.halfSystem.costMin)} –{" "}
                {formatPeso(results.halfSystem.costMax)}
              </Text>

              <View className="flex-row justify-between mt-5">
                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">
                    Estimated annual savings
                  </Text>
                  <Text className="text-green-600 font-rubik-bold text-lg mt-1">
                    {formatPeso(results.halfSystem.savings)}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">
                    Estimated panels
                  </Text>
                  <Text className="font-rubik-bold text-lg mt-1">
                    {results.halfSystem.panels} panels
                  </Text>
                </View>
              </View>

              <View className="border-t border-gray-100 mt-4 pt-4">
                <Text className="text-gray-500 text-xs">
                  Suggested inverter
                </Text>
                <Text className="font-rubik-bold text-gray-900 mt-1">
                  {results.halfSystem.inverter}
                </Text>
              </View>
            </View>

            {/* Full Capacity */}
            <View className="bg-white rounded-3xl p-5 mt-4 border border-green-200">
              <View className="flex-row justify-between items-center">
                <Text className="text-lg font-rubik-bold text-gray-900">
                  Full Capacity System
                </Text>

                <View className="bg-green-100 px-3 py-1 rounded-full">
                  <Text className="text-green-700 text-xs font-rubik-bold">
                    MAXIMUM COVERAGE
                  </Text>
                </View>
              </View>

              <Text className="text-sm text-gray-500 mt-3">
                Estimated system cost
              </Text>

              <Text className="text-2xl font-rubik-bold text-gray-900 mt-1">
                {formatPeso(results.fullSystem.costMin)} –{" "}
                {formatPeso(results.fullSystem.costMax)}
              </Text>

              <View className="flex-row justify-between mt-5">
                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">
                    Estimated annual savings
                  </Text>
                  <Text className="text-green-600 font-rubik-bold text-lg mt-1">
                    {formatPeso(results.fullSystem.savings)}
                  </Text>
                </View>

                <View className="flex-1">
                  <Text className="text-gray-500 text-xs">
                    Estimated panels
                  </Text>
                  <Text className="font-rubik-bold text-lg mt-1">
                    {results.fullSystem.panels} panels
                  </Text>
                </View>
              </View>

              <View className="border-t border-gray-100 mt-4 pt-4">
                <Text className="text-gray-500 text-xs">
                  Suggested inverter
                </Text>
                <Text className="font-rubik-bold text-gray-900 mt-1">
                  {results.fullSystem.inverter}
                </Text>
              </View>
            </View>

            {/* Contact */}

            {/* Contact */}
            <View className="bg-gray-900 rounded-3xl p-6 mt-6">
              <Text className="text-white text-xl font-rubik-bold">
                Ready to Go Solar?
              </Text>

              <Text className="text-gray-300 text-sm mt-2 leading-5">
                Have questions about your solar estimate? Chat with SOLWER
                directly through Messenger or WhatsApp.
              </Text>

              <TouchableOpacity
                onPress={handleMessenger}
                className="bg-blue-600 p-4 rounded-2xl mt-5"
                activeOpacity={0.85}
              >
                <Text className="text-white text-center font-rubik-bold">
                  Chat with Us on Facebook
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleWhatsApp}
                className="bg-green-500 p-4 rounded-2xl mt-3"
                activeOpacity={0.85}
              >
                <Text className="text-white text-center font-rubik-bold">
                  Chat with Us on WhatsApp
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  Linking.openURL("https://www.facebook.com/solarsolwer")
                }
                className="mt-4"
              >
                <Text className="text-blue-300 text-center text-sm">
                  Visit SOLWER Facebook Page
                </Text>
              </TouchableOpacity>

              <Text className="text-gray-400 text-xs text-center mt-4">
                SOLWER Solar Power Solutions
              </Text>
              <Text className="text-center text-sm text-gray-500 mt-1">
                +63 936 123 6284
              </Text>
              <Text className="text-center text-sm text-gray-500 mt-1">
                +63 956 830 9897
              </Text>
              <Text className="text-center text-sm text-gray-500">
                solarsolwer@gmail.com
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Explore;
