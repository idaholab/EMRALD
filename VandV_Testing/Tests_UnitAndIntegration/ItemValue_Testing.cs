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

    //exposes the protected settings so the ocResample behavior can be tested directly.
    private class ResampleFailRateEvent : FailProbEvent
    {
      public ResampleFailRateEvent(SimVariable lambdaVar)
        : base("ResampleFailRate", 0.0, TimeSpan.FromHours(1), TimeSpan.FromHours(24))
      {
        lambdaVariable = lambdaVar;
        onVarChange = EnOnChangeTask.ocResample;
      }
    }

    [Fact]
    [Description("Tests that ocResample on a failure rate samples from the current time, so an unchanged rate matches ocIgnore.")]
    public void FailRateEventResample()
    {
      SetupTheTest(GetCurrentMethodName());
      var lambda = new SimGlobVariable("Lambda", typeof(double), 0.001);
      var now = TimeSpan.FromHours(800);
      int survived = 0;
      int failedNow = 0;
      int early = 0;
      for (int i = 0; i < 20000; i++)
      {
        var ev = new ResampleFailRateEvent(lambda);
        TimeSpan occur = ev.NextTime(TimeSpan.Zero);
        if (occur <= now)
        {
          continue; //failed before the change
        }

        survived++;
        TimeSpan newOccur = ev.RedoNextTime(TimeSpan.Zero, now, occur);
        Assert.True(newOccur >= now);
        if (newOccur == now)
        {
          failedNow++;
        }

        if ((newOccur - now).TotalHours < 100)
        {
          early++;
        }
      }

      //memoryless, so the resampled time from now is Exp(0.001), ~9.5% in the first 100 h (not ~55% failing at 800 h).
      double expected = 1 - Math.Exp(-0.001 * 100);
      Assert.InRange((double)early / survived, expected - 0.02, expected + 0.02);
      Assert.True(failedNow < 5);
    }

    [Fact]
    [Description("Tests that ocResample on a timer stays anchored at the timer creation time.")]
    public void TimerEventResample()
    {
      SetupTheTest(GetCurrentMethodName());
      var mainModel = new EmraldModel();
      var timeVar = new SimGlobVariable("TimerLen", typeof(double), 10.0);
      mainModel.allVariables.Add(timeVar);
      dynamic jsonObj = JsonConvert.DeserializeObject(
        "{\"Event\":{\"name\":\"T\",\"evType\":\"etTimer\",\"mainItem\":false,\"time\":\"TimerLen\",\"useVariable\":true," +
        "\"timeVariableUnit\":\"trHours\",\"onVarChange\":\"ocResample\"}}");
      var ev = new TimerEvent();
      ev.DeserializeDerived(jsonObj, true, mainModel, false);
      ev.LoadObjLinks(jsonObj, true, mainModel);

      //created at 100 h for 10 h; at 105 h the length changes to 20 h so it occurs at 120 h.
      timeVar.SetValue(20.0);
      TimeSpan occur = ev.RedoNextTime(TimeSpan.FromHours(100), TimeSpan.FromHours(105), TimeSpan.FromHours(110));
      Assert.Equal(120.0, occur.TotalHours, 6);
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

  }
}
