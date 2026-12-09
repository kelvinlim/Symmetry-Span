/*
 * Example plugin template
 */

jsPsych.plugins["spatial-span-recall"] = (function() {

  var plugin = {};

  jsPsych.pluginAPI.registerPreload('visual-search-circle', 'target', 'image');
  jsPsych.pluginAPI.registerPreload('visual-search-circle', 'foil', 'image');
  jsPsych.pluginAPI.registerPreload('visual-search-circle', 'fixation_image', 'image');


  plugin.info = {
    name: 'spatial-span-recall',
    description: '',
    parameters: {
      grid_size: {
        type: jsPsych.plugins.parameterType.INT, // INT, IMAGE, KEYCODE, STRING, FUNCTION, FLOAT
        default_value: 4,
        description: 'size of grid for stimuli.'
      },
      trial_duration: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Trial duration',
        default: null,
        description: 'How long to show the trial.'
      },
      size_cells: {
        type: jsPsych.plugins.parameterType.INT,
        pretty_name: 'Trial duration',
        default: 70,
        description: 'How long to show the trial.'
      },
      correct_order: {
        type:jsPsych.plugins.parameterType.INT,
        default: undefined,
        description: 'Record the correct array'
      }
    }
  }


  plugin.trial = function(display_element, trial) {

    // making matrix:
    var grid = trial.grid_size;
    var recalledGrid = [];
    var correctGrid = trial.correct_order
    var nRecalled = 0
    var nothing = " "
    var acc = 0

    function indexOfArray(val, array) {
      var
        hash = {},
        indexes = {},
        i, j;
      for(i = 0; i < array.length; i++) {
        hash[array[i]] = i;
      }
      return (hash.hasOwnProperty(val)) ? hash[val] : -1;
    };

    var divArray = []
    var ttArray = []
    var correctArray=[]
    var Distance = []
    var timeRT = []

    function indexToCoordinates(index) {
      var x = index % gridSize;
      var y = Math.floor(index/gridSize);
      return [x, y];
    }

    function coordDistance(coord1,coord2) {
      var xDist = coord1[0] - coord2[0];
      var yDist = coord1[1] - coord2[1];
      return Math.round(Math.sqrt(Math.pow(xDist,2) + Math.pow(yDist,2))*1000)/1000
    }

    var fastTap = typeof jsPsych.pluginAPI.bindFastTap === "function" && typeof jsPsych.pluginAPI.now === "function";
    var start_time = 0;
    function responseNow() {
      return fastTap ? jsPsych.pluginAPI.now() : Date.now();
    }

    function recordResponse(data, tapTime){
      var tt = data.getAttribute('id')
      var div = document.getElementById(tt);
      var ttSel = ("#"+tt)
      nRecalled += 1
      div.innerHTML = nRecalled
      display_element.querySelector(ttSel).className += '-responded';
      recalledGrid.push(data.getAttribute('data-choice'));
      ttArray.push(ttSel)
      divArray.push(div)
      var clickTime = (typeof tapTime === "number" ? tapTime : responseNow()) - start_time;
      timeRT.push(clickTime);
    }

    function clearSpace(){
      if (nRecalled>0){
      recalledGrid = recalledGrid.slice(0, (recalledGrid.length-1))
      console.log(recalledGrid)
      var div = divArray[divArray.length-1]
      var tt = ttArray[ttArray.length-1]
      nRecalled -= 1
      div.innerHTML = nothing
      display_element.querySelector(tt).className ="jspsych-btn-grid"
      divArray = divArray.slice(0, (divArray.length-1))
      ttArray = ttArray.slice(0, (ttArray.length-1))
      timeRT = timeRT.slice(0, (timeRT.length-1))
      }
      // for (i=0; i<matrix.length; i++){
      //  var id = "jspsych-spatial-span-grid-button-"+i
      //   var div = document.getElementById(id);
      //   div.innerHTML = nothing
      //   display_element.querySelector("#"+"jspsych-spatial-span-grid-button-"+i).className ="jspsych-btn-grid"
      // }
    }

    // blankSpace = function(){
    //   recalledGrid.push("blank")
    //   nRecalled+=1
    // }

    var matrix = [];
    for (var i=0; i<grid; i++){
      m1 = i;
      for (var h=0; h<grid; h++){
        m2 = h;
        matrix.push([m1,m2])
      }
    };

    //red_box = trial.selected_box

    paper_size = grid*trial.size_cells;

    var cellHtml = "";
    for (var i=0; i<matrix.length; i++){
      cellHtml += '<div class="jspsych-btn-grid" style="position: absolute; top:' +
        (matrix[i][0] * (trial.size_cells - 3)) + 'px; left:' +
        (matrix[i][1] * (trial.size_cells - 3)) + 'px;" id="jspsych-spatial-span-grid-button-' +
        i + '" data-choice="' + i + '" role="button">' + nothing + '</div>';
    }

    // One write, with real closing tags. The old self-closing grid div plus
    // innerHTML += rebuilt the cells (and dropped listeners) on every append.
    display_element.innerHTML =
      '<div style="font-size:24px; margin-bottom: 40px;">RECALL</div>' +
      '<div id="jspsych-html-button-response-btngroup" style="position: relative; width:' +
      paper_size + 'px; height:' + paper_size + 'px; margin: 0 auto; touch-action: manipulation;">' +
      cellHtml + '</div>' +
      '<div class="jspsych-btn-numpad" style="display: inline-block; margin-top:30px; margin-right:10px; width:110px" id="jspsych-html-button-response-button-clear" role="button">Backspace</div>' +
      '<div class="jspsych-btn-numpad" style="display: inline-block; margin-top:30px; margin-left:10px; width:110px" id="jspsych-html-button-response-button" role="button">Continue</div>';

    var recallCells = display_element.querySelectorAll(".jspsych-btn-grid");
    for (var r = 0; r < recallCells.length; r++) {
      (function(cell) {
        var respond = function(e) { recordResponse(cell, e && e.tapTime); };
        if (fastTap) {
          jsPsych.pluginAPI.bindFastTap(cell, respond);
        } else {
          cell.addEventListener("click", respond);
        }
      })(recallCells[r]);
    }
    var clearBtn = display_element.querySelector("#jspsych-html-button-response-button-clear");
    if (fastTap) {
      jsPsych.pluginAPI.bindFastTap(clearBtn, function() { clearSpace(); });
    } else {
      clearBtn.addEventListener("click", function() { clearSpace(); });
    }

    start_time = responseNow();
    var continueBtn = display_element.querySelector('#jspsych-html-button-response-button');
    var finishRecall = function(e) {
      var acc = 0
      for (var i=0; i<correctGrid.length; i++){
        var id = indexOfArray(correctGrid[i], matrix)
        correctArray.push(id)
        if (recalledGrid[i] == id){
          acc += 1
        }
      const recalledCoord = indexToCoordinates(recalledGrid[i]);
      const correctCoord = indexToCoordinates(id);
      const distance = coordDistance(recalledCoord,correctCoord);
      Distance.push(distance);
      }
      console.log(acc)
      console.log(timeRT)
      console.log(Distance)
      choice = 0
      console.log(indexOfArray(correctGrid[1], matrix), recalledGrid[1])
      after_response(acc, e && e.tapTime);
    };
    if (fastTap) {
      jsPsych.pluginAPI.bindFastTap(continueBtn, finishRecall);
    } else {
      continueBtn.addEventListener("click", finishRecall);
    }

    var response = {
      rt: null,
      button: null
    };

    // function checkResponse(){
    //
    // }
    //
    function after_response(choice, tapTime) {

      // measure rt from the pointerdown that confirmed the recall
      var end_time = (typeof tapTime === "number") ? tapTime : responseNow();
      var rt = end_time - start_time;
      var choiceRecord = choice;
      response.button = choice;
      response.rt = rt;
  

      // after a valid response, the stimulus will have the CSS class 'responded'
      // which can be used to provide visual feedback that a response was recorded
      //display_element.querySelector('#jspsych-html-button-response-stimulus').className += ' responded';

      // disable all the buttons after a response
      var btns = document.querySelectorAll('.jspsych-html-button-response-button button');
      for(var i=0; i<btns.length; i++){
        //btns[i].removeEventListener('click');
        btns[i].setAttribute('disabled', 'disabled');
      }

      clear_display();
        end_trial();
    };

    if (trial.trial_duration !== null) {
      jsPsych.pluginAPI.setTimeout(function() {
        clear_display();
        end_trial();
      }, trial.trial_duration);
    }

    function clear_display(){
        display_element.innerHTML = '';
    }

    function end_trial() {

      // kill any remaining setTimeout handlers
      jsPsych.pluginAPI.clearAllTimeouts();

      // gather the data to store for the trial
      var trial_data = {
        rt: response.rt,
        recall: recalledGrid,
        stimuli: correctArray,
        distance: Distance,
        timeRT,
        accuracy: response.button,
        rt_event: fastTap ? "pointerdown" : "click",
        rt_clock: fastTap ? "performance.now" : "Date.now"
      }

      // move on to the next trial
      jsPsych.finishTrial(trial_data);
    }
  };

  return plugin;
})();
