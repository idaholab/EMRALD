// Copyright 2021 Battelle Energy Alliance
// Unit and integration tests for individual simulation item value calculations, including failure rate event sampling.

using System;
using SimulationDAL;
using Xunit;
using System.IO;
using Newtonsoft.Json;
using Testing;

//using System.Windows.Forms;

namespace UnitAndIntegrationTesting
{
  // Do not run multiple test classes in parallel, as it can cause some tests to fail: https://tsuyoshiushio.medium.com/controlling-the-serial-and-parallel-test-on-xunit-6174326da196
  [Collection("Serial")]
  //construct each of the types of model objects from JSON and then get the JSON back and compare.
  public class ItemValue_Testing : TestingBaseClass
  {

    #region Setup Code

    protected override string CompareFilesDir()
    {
      return MainTestDir() + "CompareFiles" + Path.AltDirectorySeparatorChar;
    }

    protected override string ModelFolder()
    {
      return "UnitTestItems" + Path.AltDirectorySeparatorChar;
    }

    protected override string TestFolder()
    {
      throw new NotImplementedException();
    }
    
    private void SetupTheTest(string testName, EmraldModel model = null)
    {
      // Reset IDs and the public async Task number generator so tests don't fail when run together
      SingleNextIDs.Instance.ResetAllIDs();
      SingleRandom.Reset(0);
      // set up the public async Task number generator so it starts with the same key each time.
      if (model != null)
        model.rootPath = CommonFunctions.NormalizeGetFullPath(MainTestDir() + ModelFolder());
    }
       
    #endregion

    /////////////////
    // Event Tests
    //////////////////

    [Fact]
    [Description("Tests to verify that the failure rate event samples as expected.")]
    public void FailRateEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      FailProbEvent ev = new FailProbEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      TimeSpan s = ev.NextTime(TimeSpan.FromSeconds(0));
      Assert.True(s.TotalMilliseconds == 77730.9248);
    }

    [Fact]
    [Description("Tests to verify that the timer event samples as expected.")]
    public void TimerEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      TimerEvent ev = new TimerEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      TimeSpan s = ev.NextTime(TimeSpan.FromSeconds(0));
      Assert.True((s.TotalMilliseconds - 300000) < 1);
    }

    [Fact]
    [Description("Tests to verify that the exponential distribution rate event samples as expected.")]
    public void ExpDistEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();

      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      TimeSpan s = ev.NextTime(TimeSpan.FromSeconds(0));
      Assert.True(s.TotalMilliseconds == 276367885.3593); 

    }


    [Fact]
    [Description("Tests to verify that the normal distribution rate event samples as expected.")]
    public void NormDistEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      Assert.True(ev.NextTime(TimeSpan.FromSeconds(0)).TotalMilliseconds == 45286473.5153);
    }

    [Fact]
    [Description("Tests to verify that the Weibul distribution event samples as expected.")]
    public void WeibDistEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      TimeSpan s = ev.NextTime(TimeSpan.FromSeconds(0));
      Assert.True(s.TotalMilliseconds == 2036054.5867);
    }


    [Fact]
    [Description("Tests to verify that the log normal event samples as expected.")]
    public void LogNormDistEventValue()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      //for some items, if the item JSON references other items they will need to be added to the main model
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //test for correct value, known because of key used in public async Task
      double time = ev.NextTime(TimeSpan.FromSeconds(0)).TotalMilliseconds;
      Assert.True(time == 2592841926.2083);
    }

    [Fact]
    [Description("Tests that a distribution with no minimum that can sample negative values (Normal, mean 2 h, std 2 h) never returns a negative time, so the event cannot be queued in the past.")]
    public void NormDistNoMinNeverNegative()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //about 16% of raw samples are negative, so 1000 samples will hit the clamp many times.
      int zeroCnt = 0;
      for (int i = 0; i < 1000; i++)
      {
        TimeSpan s = ev.NextTime(TimeSpan.FromHours(10));
        Assert.True(s >= TimeSpan.Zero, "Sampled time was negative: " + s);
        if (s == TimeSpan.Zero)
          zeroCnt++;
      }

      //make sure negative samples were actually produced and clamped, not just avoided.
      Assert.True(zeroCnt > 0);
    }

    [Fact]
    [Description("Tests that a negative maximum on a distribution is clamped to zero instead of returning a negative time.")]
    public void NormDistNegMaxClampedToZero()
    {
      string testName = GetCurrentMethodName(); //function name must match the name of the test model and saved in the models folder.
      EmraldModel mainModel = new EmraldModel();
      SetupTheTest(testName, mainModel);

      DistEvent ev = new DistEvent();
      //use a sample JSON piece to set the values
      string fileLoc = MainTestDir() + ModelFolder() + testName + ".json";
      string jsonModel = "";
      if (File.Exists(fileLoc))
        jsonModel = File.ReadAllText(fileLoc);
      else
        throw new Exception("Failed to find create json file for " + testName);

      dynamic jsonObj = JsonConvert.DeserializeObject(jsonModel);
      ev.DeserializeDerived(jsonObj, true, mainModel, false);

      //maximum is -1 h, so every sample is capped below zero and must come back as zero.
      for (int i = 0; i < 100; i++)
      {
        Assert.Equal(TimeSpan.Zero, ev.NextTime(TimeSpan.FromHours(10)));
      }
    }

    /////////////////
    // Variable Tests
    //////////////////

    //make an accrual variable on State2 using the given table type data, return it and the state ID.
    private AccrualVariable MakeTableAccrualVar(string multRate, string table, out int stateID)
    {
      var mainModel = new EmraldModel();
      SetupTheTest(GetCurrentMethodName(), mainModel);

      dynamic stateObj = JsonConvert.DeserializeObject(File.ReadAllText(MainTestDir() + ModelFolder() + "StateTest2.json"));
      dynamic diagramObj = JsonConvert.DeserializeObject(File.ReadAllText(MainTestDir() + ModelFolder() + "DiagramTest.json"));
      new Diagram(EnDiagramType2.dtMulti).DeserializeDerived(diagramObj, true, mainModel, false);
      var state = new State();
      state.DeserializeDerived(stateObj, true, mainModel, false);

      dynamic varObj = JsonConvert.DeserializeObject(
        "{\"Variable\":{\"name\":\"AccrVar\",\"varScope\":\"gtAccrual\",\"value\":0,\"type\":\"double\",\"accrualStatesData\":[" +
        "{\"stateName\":\"State2\",\"type\":\"ctTable\",\"accrualMult\":0,\"multRate\":\"" + multRate + "\",\"accrualTable\":" + table + "}]}}");
      var accVar = new AccrualVariable();
      accVar.DeserializeDerived(varObj, true, mainModel, false);
      accVar.LoadObjLinks(varObj, true, mainModel);

      stateID = state.id;
      return accVar;
    }

    [Theory]
    [Description("Tests that a table accrual variable integrates the piecewise rate, including the partial last segment and past the last row.")]
    [InlineData(5, 10)]
    [InlineData(10, 20)]
    [InlineData(15, 45)]
    [InlineData(20, 70)]
    [InlineData(25, 75)]
    public void VarAccrTableValue(double hoursInState, double expected)
    {
      var accVar = MakeTableAccrualVar("trHours", "[[0,2],[10,5],[20,1]]", out int stateID);
      accVar.Accrue(TimeSpan.FromHours(hoursInState), stateID);
      Assert.Equal(expected, accVar.dblValue, 6);
    }

    [Fact]
    [Description("Tests that a table accrual variable uses the multRate units for the table times and rates.")]
    public void VarAccrTableDaysValue()
    {
      //2 per day for the first day, then 5 per day.
      var accVar = MakeTableAccrualVar("trDays", "[[0,2],[1,5]]", out int stateID);
      accVar.Accrue(TimeSpan.FromHours(12), stateID);
      Assert.Equal(1.0, accVar.dblValue, 6);

      //accrues on top of the current value; 36 h = 1 day at 2 + 0.5 day at 5.
      accVar.Accrue(TimeSpan.FromHours(36), stateID);
      Assert.Equal(1.0 + 4.5, accVar.dblValue, 6);
    }

  }
}
