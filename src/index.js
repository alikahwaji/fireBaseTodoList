  document.addEventListener('DOMContentLoaded', function() {
    var elems = document.querySelectorAll('.modal');
    var instances = M.Modal.init(elems);
  });


    // Your web app's Firebase configuration
  var firebaseConfig = {
    apiKey: "AIzaSyCtAZFeYUH6wU85tTOUUmxX57vrZgfLbxc",
    authDomain: "todolist-a56dd.firebaseapp.com",
    databaseURL: "https://todolist-a56dd.firebaseio.com",
    projectId: "todolist-a56dd",
    storageBucket: "todolist-a56dd.appspot.com",
    messagingSenderId: "285759290972",
    appId: "1:285759290972:web:1805d17eefb47f47117099"
  };
  // Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();
const provider = new firebase.auth.GoogleAuthProvider();

const todoList = document.querySelector('#todo-list')
const form = document.querySelector('#add-todo-form')
const updateBtn = document.querySelector('#update')
const userInfo = document.querySelector('#user-info')
const signInBtn = document.querySelector('#sign-in')
const signOutBtn = document.querySelector('#sign-out')
const loadingEl = document.querySelector('#loading')
let updateId = null
let unsubscribe = null

function renderList(doc) {
  let li = document.createElement('li');
  li.className = "collection-item"
  li.setAttribute('data-id', doc.id)
  let div = document.createElement('div');
  let title = document.createElement('span')
  title.textContent = doc.data().title
  let anchor = document.createElement('a')
  anchor.href = "#modal1"
  anchor.className = "modal-trigger secondary-content"
  let editBtn = document.createElement('i')
  editBtn.className = "material-icons"
  editBtn.innerText = "edit"
  let deleteBtn = document.createElement('i')
  deleteBtn.className = "material-icons secondary-content"
  deleteBtn.innerText = "delete"
  anchor.appendChild(editBtn)
  div.appendChild(title)
  div.appendChild(deleteBtn)
  div.appendChild(anchor)
  li.appendChild(div)

  deleteBtn.addEventListener('click', e => {
    let id = e.target.parentElement.parentElement.getAttribute('data-id')
    if (confirm('Delete this task?')) {
      db.collection('todo').doc(id).delete().then(() => {
        M.toast({html: 'Task deleted'})
      }).catch(err => {
        console.error(err)
        M.toast({html: 'Failed to delete task'})
      })
    }

  })

  editBtn.addEventListener('click', e => {
    updateId = e.target.parentElement.parentElement.parentElement.getAttribute('data-id')
    const currentTitle = title.textContent
    const editInput = document.getElementById('newtitle')
    if (editInput) {
      editInput.value = currentTitle
      // Ensure label/placeholder alignment for Materialize if needed
      setTimeout(() => M.updateTextFields && M.updateTextFields(), 0)
    }
  })

  todoList.append(li)
}
updateBtn.addEventListener('click', e => {
  const newTitle = document.getElementById('newtitle').value.trim()
  if (!newTitle) {
    M.toast({html: 'Title cannot be empty'})
    return
  }
  if (!updateId) return
  db.collection('todo').doc(updateId).update({
    title : newTitle
  }).then(() => {
    M.toast({html: 'Task updated'})
  }).catch(err => {
    console.error(err)
    M.toast({html: 'Failed to update task'})
  })
})

function validateForm() {
  const v = (form.title.value || '').trim()
  if (!v) {
    M.toast({html: 'Please enter a task title'})
    return false
  }
  return true
}

form.addEventListener('submit', e => {
  e.preventDefault()
  if (!auth.currentUser) {
    M.toast({html: 'Please sign in to add tasks'})
    return
  }
  if (!validateForm()) return
  const data = {
    title: form.title.value.trim(),
    ownerId: auth.currentUser.uid,
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
  }
  db.collection('todo').add(data).then(() => {
    form.title.value = ""
    M.toast({html: 'Task added'})
  }).catch(err => {
    console.error(err)
    M.toast({html: 'Failed to add task'})
  })
})


function setLoading(show) {
  if (!loadingEl) return
  loadingEl.style.display = show ? 'block' : 'none'
}

function clearList() {
  while (todoList.firstChild) todoList.removeChild(todoList.firstChild)
}

function subscribeToTodos(uid) {
  setLoading(true)
  if (unsubscribe) {
    unsubscribe()
    unsubscribe = null
  }
  unsubscribe = db.collection('todo')
    .where('ownerId', '==', uid)
    .orderBy('createdAt', 'desc')
    .onSnapshot(snapshot => {
      let changes = snapshot.docChanges()
      changes.forEach(change => {
        if (change.type === 'added') {
          renderList(change.doc)
        } else if (change.type === 'removed') {
          let li = todoList.querySelector(`[data-id=${change.doc.id}]`)
          if (li && li.parentElement) {
            todoList.removeChild(li)
          }
        } else if (change.type === 'modified') {
          let li = todoList.querySelector(`[data-id=${change.doc.id}]`)
          if (li) {
            li.getElementsByTagName('span')[0].textContent = change.doc.data().title
          }
        }
      })
      setLoading(false)
    }, err => {
      console.error(err)
      M.toast({html: 'Failed to load tasks'})
      setLoading(false)
    })
}

signInBtn.addEventListener('click', async () => {
  try {
    await auth.signInWithPopup(provider)
  } catch (err) {
    console.error(err)
    M.toast({html: 'Sign-in failed'})
  }
})

signOutBtn.addEventListener('click', async () => {
  try {
    if (unsubscribe) { unsubscribe(); unsubscribe = null }
    await auth.signOut()
  } catch (err) {
    console.error(err)
    M.toast({html: 'Sign-out failed'})
  }
})

auth.onAuthStateChanged(user => {
  if (user) {
    userInfo.textContent = `Signed in as ${user.displayName || user.email}`
    signInBtn.style.display = 'none'
    signOutBtn.style.display = 'inline-block'
    form.querySelector('button[type="submit"]').disabled = false
    form.title.disabled = false
    clearList()
    subscribeToTodos(user.uid)
  } else {
    userInfo.textContent = 'Not signed in'
    signInBtn.style.display = 'inline-block'
    signOutBtn.style.display = 'none'
    clearList()
    if (unsubscribe) { unsubscribe(); unsubscribe = null }
    form.querySelector('button[type="submit"]').disabled = true
    form.title.disabled = true
    setLoading(false)
  }
})