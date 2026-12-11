from rest_framework.routers import DefaultRouter
from catalog.manager_api import ManagerProductViewSet, ManagerReviewViewSet
from orders.manager_api import ManagerOrderViewSet

router = DefaultRouter()
router.register("orders", ManagerOrderViewSet, basename="manager-order")
router.register("products", ManagerProductViewSet, basename="manager-product")
router.register("reviews", ManagerReviewViewSet, basename="manager-review")

urlpatterns = router.urls
