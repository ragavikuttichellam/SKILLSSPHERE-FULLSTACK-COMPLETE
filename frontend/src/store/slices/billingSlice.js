import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { billingApi } from '../../api/billingApi';

const initialState = {
  subscription: null,
  subStatus: 'idle',     // idle | loading | succeeded | failed

  invoices: [],
  invoiceStatus: 'idle',

  checkoutStatus: 'idle', // idle | creating_order | verifying | succeeded | failed
  checkoutError: null,
};

function extractError(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong.';
}

export const fetchSubscription = createAsyncThunk('billing/fetchSub', async (_, { rejectWithValue }) => {
  try {
    const { data } = await billingApi.getSubscription();
    return data.data.subscription;
  } catch (err) {
    return rejectWithValue(extractError(err));
  }
});

export const fetchInvoices = createAsyncThunk('billing/fetchInvoices', async (_, { rejectWithValue }) => {
  try {
    const { data } = await billingApi.getInvoices();
    return data.data.payments;
  } catch (err) {
    return rejectWithValue(extractError(err));
  }
});

export const cancelSubscription = createAsyncThunk('billing/cancel', async (_, { rejectWithValue }) => {
  try {
    await billingApi.cancelSubscription();
    return true;
  } catch (err) {
    return rejectWithValue(extractError(err));
  }
});

/**
 * Creates a Razorpay order for a plan, opens the Razorpay modal, waits for
 * the user to pay, then calls the verify endpoint with the payment proof.
 *
 * The Razorpay modal is opened via the global `Razorpay` constructor loaded
 * from the CDN script in index.html — this thunk bridges that imperative
 * modal API with Redux's declarative state management.
 */
export const subscribeToPlan = createAsyncThunk(
  'billing/subscribeToPlan',
  async ({ plan, userName, userEmail }, { rejectWithValue }) => {
    try {
      const { data: orderData } = await billingApi.createPlanOrder(plan);
      const { orderId, amount, currency, keyId } = orderData.data;

      return new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: keyId,
          amount,
          currency,
          order_id: orderId,
          name: 'SkillSphere',
          description: `${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan — Monthly`,
          prefill: { name: userName, email: userEmail },
          theme: { color: '#6C47FF' },
          handler: async (response) => {
            try {
              const { data: verifyData } = await billingApi.verifyPlanPayment({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                plan,
              });
              resolve(verifyData.data);
            } catch (err) {
              reject(new Error(extractError(err)));
            }
          },
          modal: {
            ondismiss: () => reject(new Error('Payment cancelled.')),
          },
        });
        rzp.open();
      });
    } catch (err) {
      return rejectWithValue(extractError(err));
    }
  }
);

/**
 * Same pattern as subscribeToPlan but for buying a single course.
 * Returns { courseId } on success so the caller can navigate to /learn/:courseId.
 */
export const purchaseCourse = createAsyncThunk(
  'billing/purchaseCourse',
  async ({ courseId, courseName, userName, userEmail }, { rejectWithValue }) => {
    try {
      const { data: orderData } = await billingApi.createCourseOrder(courseId);
      const { orderId, amount, currency, keyId } = orderData.data;

      return new Promise((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: keyId,
          amount,
          currency,
          order_id: orderId,
          name: 'SkillSphere',
          description: courseName,
          prefill: { name: userName, email: userEmail },
          theme: { color: '#6C47FF' },
          handler: async (response) => {
            try {
              const { data: verifyData } = await billingApi.verifyCoursePayment({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                courseId,
              });
              resolve(verifyData.data);
            } catch (err) {
              reject(new Error(extractError(err)));
            }
          },
          modal: {
            ondismiss: () => reject(new Error('Payment cancelled.')),
          },
        });
        rzp.open();
      });
    } catch (err) {
      return rejectWithValue(extractError(err));
    }
  }
);

const billingSlice = createSlice({
  name: 'billing',
  initialState,
  reducers: {
    clearCheckoutStatus(state) {
      state.checkoutStatus = 'idle';
      state.checkoutError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubscription.pending, (state) => { state.subStatus = 'loading'; })
      .addCase(fetchSubscription.fulfilled, (state, action) => {
        state.subStatus = 'succeeded';
        state.subscription = action.payload;
      })
      .addCase(fetchSubscription.rejected, (state) => { state.subStatus = 'failed'; })

      .addCase(fetchInvoices.pending, (state) => { state.invoiceStatus = 'loading'; })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.invoiceStatus = 'succeeded';
        state.invoices = action.payload;
      })
      .addCase(fetchInvoices.rejected, (state) => { state.invoiceStatus = 'failed'; })

      .addCase(cancelSubscription.fulfilled, (state) => {
        if (state.subscription) state.subscription.cancelAtPeriodEnd = true;
      })

      .addCase(subscribeToPlan.pending, (state) => {
        state.checkoutStatus = 'creating_order';
        state.checkoutError = null;
      })
      .addCase(subscribeToPlan.fulfilled, (state) => {
        state.checkoutStatus = 'succeeded';
      })
      .addCase(subscribeToPlan.rejected, (state, action) => {
        state.checkoutStatus = 'failed';
        state.checkoutError = action.payload;
      })

      .addCase(purchaseCourse.pending, (state) => {
        state.checkoutStatus = 'creating_order';
        state.checkoutError = null;
      })
      .addCase(purchaseCourse.fulfilled, (state) => {
        state.checkoutStatus = 'succeeded';
      })
      .addCase(purchaseCourse.rejected, (state, action) => {
        state.checkoutStatus = 'failed';
        state.checkoutError = action.payload;
      });
  },
});

export const { clearCheckoutStatus } = billingSlice.actions;
export default billingSlice.reducer;

export const selectSubscription = (state) => state.billing.subscription;
export const selectSubStatus = (state) => state.billing.subStatus;
export const selectInvoices = (state) => state.billing.invoices;
export const selectInvoiceStatus = (state) => state.billing.invoiceStatus;
export const selectCheckoutStatus = (state) => state.billing.checkoutStatus;
export const selectCheckoutError = (state) => state.billing.checkoutError;
