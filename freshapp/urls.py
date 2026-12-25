from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from . import views

urlpatterns = [
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("signup/", views.signup_view, name="signup"),

    path("", views.index, name="index"),
    path("add-list/", views.add_list, name="add_list"),
    path("rename-list/", views.rename_list, name="rename_list"),
    path("remove-list/", views.remove_list, name="remove_list"),
    path("add-task/", views.add_task, name="add_task"),
    path("add-subtask/", views.add_subtask, name="add_subtask"),
    path("complete-task/", views.complete_task, name="complete_task"),
    path("complete-refreshing-task/", views.complete_refreshing_task, name="complete_refreshing_task"),
    path("edit-task/", views.edit_task, name="edit_task"),
    path("edit-details/", views.edit_details, name="edit_details"),
    path("remove-task/", views.remove_task, name="remove_task"),

    path("did/", views.did, name="did"),

    path("track/", views.track, name="track"),

    path("advice/", views.advice, name="advice"),
    path("article/<int:article_id>", views.article, name="article"),
    path("chat/", views.chat, name="chat"),

    path("api/respond-chat/", views.respond_chat, name="api_chat"),
    path("api/delete-chat/", views.delete_chat, name="delete_chat"),
    path("api/get-lists/", views.lists_api, name="lists_api"),
    path("api/get-tasks/", views.tasks_api, name="tasks_api"),
    path("api/get-refreshing-lists/", views.refreshing_lists_api, name="refreshing_lists_api"),
    path("api/get-last-date/", views.last_date_api, name="refreshing_lists_api"),

    path("set-last-date/", views.set_last_date, name="set_last_date"),
    path("record/", views.record, name="record")
] + static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
