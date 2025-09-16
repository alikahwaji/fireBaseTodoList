  // Initialize Materialize modal components when DOM is ready
  document.addEventListener('DOMContentLoaded', function() {
    var elems = document.querySelectorAll('.modal');
    var instances = M.Modal.init(elems);
  });


  // Firebase project configuration - these are public keys for web apps
  // Security is enforced via Firestore rules and authentication
  var firebaseConfig = {
    apiKey: "AIzaSyCtAZFeYUH6wU85tTOUUmxX57vrZgfLbxc",
    authDomain: "todolist-a56dd.firebaseapp.com",
    databaseURL: "https://todolist-a56dd.firebaseio.com",
    projectId: "todolist-a56dd",
    storageBucket: "todolist-a56dd.appspot.com",
    messagingSenderId: "285759290972",
    appId: "1:285759290972:web:1805d17eefb47f47117099"
  };
  // Initialize Firebase services
  firebase.initializeApp(firebaseConfig);
  const db = firebase.firestore();                        // Firestore database client
  const auth = firebase.auth();                           // Authentication service
  const provider = new firebase.auth.GoogleAuthProvider(); // Google Sign-In provider

// DOM element references
const todoList = document.querySelector('#todo-list')   // UL container for todo items
const form = document.querySelector('#add-todo-form')   // Add todo form
const updateBtn = document.querySelector('#update')     // Update button in modal
const userInfo = document.querySelector('#user-info')   // User display name in navbar
const signInBtn = document.querySelector('#sign-in')    // Sign in button
const signOutBtn = document.querySelector('#sign-out')  // Sign out button
const loadingEl = document.querySelector('#loading')    // Loading spinner container

// State variables
let updateId = null      // ID of todo being edited
let unsubscribe = null   // Firestore listener unsubscribe function

// Render a single todo item in the list
function renderList(doc) {
  // Create list item container
  let li = document.createElement('li');
  li.className = "collection-item"              // Materialize CSS class
  li.setAttribute('data-id', doc.id)            // Store Firestore document ID
  
  // Create content wrapper
  let div = document.createElement('div');
  
  // Create title span
  let title = document.createElement('span')
  title.textContent = doc.data().title          // Display todo title
  
  // Create edit button (wrapped in anchor for modal trigger)
  let anchor = document.createElement('a')
  anchor.href = "#modal1"                       // Link to modal
  anchor.className = "modal-trigger secondary-content" // Materialize modal trigger
  let editBtn = document.createElement('i')
  editBtn.className = "material-icons"          // Material Icons font
  editBtn.innerText = "edit"                    // Edit icon
  
  // Create delete button
  let deleteBtn = document.createElement('i')
  deleteBtn.className = "material-icons secondary-content"
  deleteBtn.innerText = "delete"                // Delete icon
  
  // Assemble the DOM structure
  anchor.appendChild(editBtn)
  div.appendChild(title)
  div.appendChild(deleteBtn)
  div.appendChild(anchor)
  li.appendChild(div)

  // Delete button click handler
  deleteBtn.addEventListener('click', e => {
    let id = e.target.parentElement.parentElement.getAttribute('data-id') // Get document ID
    if (confirm('Delete this task?')) {           // Confirmation dialog
      db.collection('todo').doc(id).delete().then(() => {
        M.toast({html: 'Task deleted'})           // Success feedback
      }).catch(err => {
        console.error(err)
        M.toast({html: 'Failed to delete task'}) // Error feedback
      })
    }
  })

  // Edit button click handler
  editBtn.addEventListener('click', e => {
    updateId = e.target.parentElement.parentElement.parentElement.getAttribute('data-id') // Store ID for update
    const currentTitle = title.textContent        // Get current title text
    const editInput = document.getElementById('newtitle')
    if (editInput) {
      editInput.value = currentTitle              // Pre-fill modal input
      // Ensure Materialize label positioning is correct
      setTimeout(() => M.updateTextFields && M.updateTextFields(), 0)
    }
  })

  // Add the completed list item to the DOM
  todoList.append(li)
}
// Modal update button click handler
updateBtn.addEventListener('click', e => {
  const newTitle = document.getElementById('newtitle').value.trim() // Get trimmed input
  if (!newTitle) {                              // Validate non-empty
    M.toast({html: 'Title cannot be empty'})
    return
  }
  if (!updateId) return                         // Ensure we have a document ID
  
  // Update the document in Firestore
  db.collection('todo').doc(updateId).update({
    title : newTitle
  }).then(() => {
    M.toast({html: 'Task updated'})             // Success feedback
  }).catch(err => {
    console.error(err)
    M.toast({html: 'Failed to update task'})   // Error feedback
  })
})

// Form validation function (called by onsubmit in HTML)
function validateForm() {
  const v = (form.title.value || '').trim()     // Get trimmed title value
  if (!v) {                                     // Check if empty
    M.toast({html: 'Please enter a task title'})
    return false                                // Prevent form submission
  }
  return true                                   // Allow form submission
}

// Form submission handler for adding new todos
form.addEventListener('submit', e => {
  e.preventDefault()                            // Prevent default form submission
  
  // Require authentication
  if (!auth.currentUser) {
    M.toast({html: 'Please sign in to add tasks'})
    return
  }
  
  if (!validateForm()) return                   // Validate input
  
  // Create document data with user ownership
  const data = {
    title: form.title.value.trim(),             // Task title
    ownerId: auth.currentUser.uid,              // Current user's ID (for security)
    createdAt: firebase.firestore.FieldValue.serverTimestamp(), // Server timestamp for ordering
  }
  
  // Add to Firestore
  db.collection('todo').add(data).then(() => {
    form.title.value = ""                       // Clear form
    M.toast({html: 'Task added'})               // Success feedback
  }).catch(err => {
    console.error(err)
    M.toast({html: 'Failed to add task'})      // Error feedback
  })
})


// Show/hide loading spinner
function setLoading(show) {
  if (!loadingEl) return
  loadingEl.style.display = show ? 'block' : 'none'
}

// Clear all todo items from the DOM
function clearList() {
  while (todoList.firstChild) todoList.removeChild(todoList.firstChild)
}

// Subscribe to real-time updates for the current user's todos
function subscribeToTodos(uid) {
  setLoading(true)
  
  // Clean up any existing subscription
  if (unsubscribe) {
    unsubscribe()
    unsubscribe = null
  }
  
  // Create new subscription with user filtering and ordering
  unsubscribe = db.collection('todo')
    .where('ownerId', '==', uid)                // Only this user's todos
    .orderBy('createdAt', 'desc')               // Newest first
    .onSnapshot(snapshot => {
      let changes = snapshot.docChanges()       // Get incremental changes
      changes.forEach(change => {
        if (change.type === 'added') {          // New todo added
          renderList(change.doc)
        } else if (change.type === 'removed') { // Todo deleted
          let li = todoList.querySelector(`[data-id=${change.doc.id}]`)
          if (li && li.parentElement) {
            todoList.removeChild(li)
          }
        } else if (change.type === 'modified') { // Todo updated
          let li = todoList.querySelector(`[data-id=${change.doc.id}]`)
          if (li) {
            li.getElementsByTagName('span')[0].textContent = change.doc.data().title
          }
        }
      })
      setLoading(false)                         // Hide loading spinner
    }, err => {
      console.error(err)
      M.toast({html: 'Failed to load tasks'})  // Error handling
      setLoading(false)
    })
}

// Sign-in button click handler
signInBtn.addEventListener('click', async () => {
  try {
    await auth.signInWithPopup(provider)        // Trigger Google Sign-In popup
  } catch (err) {
    console.error(err)
    M.toast({html: 'Sign-in failed'})           // Show error to user
  }
})

// Sign-out button click handler
signOutBtn.addEventListener('click', async () => {
  try {
    if (unsubscribe) { unsubscribe(); unsubscribe = null } // Clean up subscription
    await auth.signOut()                        // Sign out from Firebase
  } catch (err) {
    console.error(err)
    M.toast({html: 'Sign-out failed'})          // Show error to user
  }
})

// Listen for authentication state changes
auth.onAuthStateChanged(user => {
  if (user) {
    // User is signed in - update UI and load their todos
    userInfo.textContent = `Signed in as ${user.displayName || user.email}`
    signInBtn.style.display = 'none'            // Hide sign-in button
    signOutBtn.style.display = 'inline-block'   // Show sign-out button
    form.querySelector('button[type="submit"]').disabled = false // Enable form
    form.title.disabled = false
    clearList()                                 // Clear any existing todos
    subscribeToTodos(user.uid)                  // Load user's todos
  } else {
    // User is signed out - update UI and disable functionality
    userInfo.textContent = 'Not signed in'
    signInBtn.style.display = 'inline-block'    // Show sign-in button
    signOutBtn.style.display = 'none'           // Hide sign-out button
    clearList()                                 // Clear todo list
    if (unsubscribe) { unsubscribe(); unsubscribe = null } // Stop listening
    form.querySelector('button[type="submit"]').disabled = true // Disable form
    form.title.disabled = true
    setLoading(false)                           // Hide loading spinner
  }
})