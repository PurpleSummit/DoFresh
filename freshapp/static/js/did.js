const response = await fetch('/api/get-lists/')
    .then(response => response.json())
    .then(async (data) => {
        globalThis.todoListsData = data;
        globalThis.allListIds = todoListsData["todo-lists"].map(todoList => todoList.id);

        const taskEntries = await Promise.all(
            allListIds.map(async (listId) => {
                const params = { list_id: listId };
                const queryString = new URLSearchParams(params).toString();
                const response_task = await fetch(`/api/get-tasks?${queryString}`);
                const json_response_task = await response_task.json();
                return [listId, json_response_task["tasks-data"]];
            })
        );
        globalThis.tasksData = new Map(taskEntries);
    });

document.getElementsByClassName('i-did-body')[0].innerHTML = ``;
document.getElementsByClassName('i-did-body')[0].innerHTML = ``;
let num_refreshing_tasks_completed = 0;

let today = new Date();
today.setHours(0, 0, 0, 0);
let yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);
let todayStr = toSimpleISOString(today);
let yesterdayStr = toSimpleISOString(yesterday);

let datesArray = []; // Array of Date objects

for (let i = 0; i < 8; i++) {
    datesArray.push(new Date(today));

    let todayStr = toSimpleISOString(today);

    let iDidDateHeader = document.createElement('div');
    iDidDateHeader.className = 'i-did-date-header';
    iDidDateHeader.id = `i-did-header-${todayStr}`;
    iDidDateHeader.innerHTML = `<h5>${ISOToDateString(todayStr)}</h5><h3></h3>`;

    document.getElementsByClassName('i-did-body')[0].appendChild(iDidDateHeader);

    today.setDate(today.getDate() - 1);
}

Array.from(allListIds).forEach(listId => {
    let boxData = todoListsData["todo-lists"].find(list => list.id == listId);

    // If it's a refreshing list, log one week's worth of past completions
    if (boxData.refreshing) {
        datesArray.forEach(date => {
            // Get each task's range of completed dates
            const tasks = tasksData.get(Number(listId));

            if (tasks && tasks.length > 0) {
                tasks.forEach(task => {
                    let completed_dates = task.completed_dates;
                    for (const range of completed_dates) {
                        let localStartStr = utcToLocalSimpleISO(range[0]);
                        let dateOneParts = localStartStr.split('-');
                        let dateOne = new Date(dateOneParts[0], dateOneParts[1] - 1, dateOneParts[2]);

                        let dateTwo;
                        if (range[1] === null) {
                            dateTwo = new Date(yesterday);
                        }
                        else {
                            let localEndStr = utcToLocalSimpleISO(range[1]);
                            let dateTwoParts = localEndStr.split('-');
                            dateTwo = new Date(dateTwoParts[0], dateTwoParts[1] - 1, dateTwoParts[2]);
                        }

                        // If the task was completed on `date`, then add the task to the I Did list for that date 
                        if (dateOne <= date && date <= dateTwo) {
                            let taskId = task.id;
                            let completed_date = toSimpleISOString(date);

                            let completedTag = `${completed_date}`;
                            if (completed_date == todayStr) {
                                completedTag += 'Today';
                            }
                            else if (completed_date == yesterdayStr) {
                                completedTag += 'Yesterday';
                            }

                            num_refreshing_tasks_completed++;

                            addHTMLTaskIDid(taskId, completed_date);
                        }
                    }
                });
            }
        });

        num_refreshing_tasks_completed += tasksData.get(Number(listId)).filter(task => !task.active).length;
    }

    // Display all the completions
    const listTasksData = tasksData.get(Number(listId));
    let completedTasks = listTasksData.filter(task => !task.active || (task.completed_for_good && utcToLocalSimpleISO(task.completed_date) == todayStr));
    if (completedTasks && completedTasks.length > 0) {
        completedTasks.forEach(taskData => {
            let taskId = taskData.id;
            let completed_date = utcToLocalSimpleISO(taskData.completed_date) || todayStr;

            if (!document.getElementById(`i-did-header-${completed_date}`)) {
                let iDidDateHeader = document.createElement('div');
                iDidDateHeader.className = 'i-did-date-header';
                iDidDateHeader.id = `i-did-header-${completed_date}`;
                iDidDateHeader.innerHTML = `<h5>${ISOToDateString(completed_date)}</h5>`;
                document.getElementsByClassName('i-did-body')[0].appendChild(iDidDateHeader);
            }

            addHTMLTaskIDid(taskId, completed_date);
        });
    }

    let emptyHeaders = document.querySelectorAll('.i-did-date-header:not(:has(.i-did-todo-task))');
    emptyHeaders.forEach(headerDiv => {
        headerDiv.style.setProperty('display', 'none', 'important');
    });
    let otherHeaders = document.querySelectorAll('.i-did-date-header:has(.i-did-todo-task)');
    otherHeaders.forEach(headerDiv => {
        headerDiv.style.setProperty('display', 'block', 'important');
    });
});

const refreshingNumberLabel = document.createElement('h5');
refreshingNumberLabel.className = 'i-did-number';
refreshingNumberLabel.textContent = `🍀 Refreshing tasks completed: ${num_refreshing_tasks_completed}`;
document.getElementsByClassName('i-did-body')[0].prepend(refreshingNumberLabel);

if (allListIds.length < 1) {
    let emptyHeaders = document.getElementsByClassName('i-did-date-header');
    Array.from(emptyHeaders).forEach(headerDiv => {
        headerDiv.style.setProperty('display', 'none', 'important');
    });
}

if (document.getElementsByClassName('i-did-todo-task').length < 1 || allListIds.length < 1) {
    document.getElementsByClassName('i-did-body')[0].innerHTML = `<div id="i-did-filler">
        <img src="../static/img/i-did-filler.svg"
            alt="zero state illustration of minimalist, checked button">
        <h5>Time to get crack-a-lacking!</h5>
        <p>We're excited to see how this will fill 😉</p>
    </div>`;
}

// completed_date is in ISO form YYYY-MM-DD
function addHTMLTaskIDid(taskId, completed_date) {

    const totalTasksData = [...globalThis.tasksData.values()].flat();
    let taskData = totalTasksData.find(task => task.id == taskId);

    let div = document.getElementById(`i-did-header-${completed_date}`);

    let completedTag;
    if (completed_date == todayStr || completed_date == yesterdayStr) {
        completedTag = `Completed ${ISOToDateString(completed_date)}`;
    }
    else {
        completedTag = `Completed on ${ISOToDateString(completed_date)}`;
    }

    let taskElement = document.createElement('div');
    taskElement.className = `todo-task i-did-todo-task i-did-${completed_date}`;
    taskElement.id = `task_${taskId}-${completed_date}`;
    taskElement.innerHTML = `
    <div>
        <div class="task-head">
            <input type='radio' checked>
            <textarea name='task-textarea' class='todo-completed-task-text' disabled>${taskData.task}</textarea>
        </div>
        <p class="i-did-completed-tag">${completedTag}</p>
    </div>`;

    div?.appendChild(taskElement);
}

function fillIfBlank(parentElement) {
    let oldFillText = parentElement.getElementsByClassName('blank-todo-fill')[0];
    if (oldFillText) {
        oldFillText.remove();
    }

    const span = document.createElement('span');
    span.className = 'blank-todo-fill';

    let randomText = fillTextArray[Math.floor(Math.random() * fillTextArray.length)];
    span.textContent = randomText;

    parentElement.appendChild(span);
}

function toSimpleISOString(date) {
    return date.toLocaleDateString('en-CA');
}

function ISOToDateString(ISOString) {
    if (ISOString == todayStr) {
        return 'Today';
    } else if (ISOString == yesterdayStr) {
        return 'Yesterday';
    }

    let months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'July', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    let dateParts = ISOString.split('-');

    return `${months[dateParts[1] - 1]} ${dateParts[2]}, ${dateParts[0]}`;
}

function utcToLocalSimpleISO(isoStr) {
    if (!isoStr) return null;
    if (!isoStr.includes('T')) {
        return isoStr;
    }
    const localDate = new Date(isoStr);
    return localDate.toLocaleDateString('en-CA');
}
